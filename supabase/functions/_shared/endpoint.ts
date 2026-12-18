import { clientIp, hashClientIp } from "./client-ip.ts";
import { ApiError, HTTP_STATUS_BY_ERROR_CODE } from "./error-codes.ts";
import { StoreError } from "./postgres-errors.ts";
import { assertHumanVisitor } from "./turnstile.ts";

export interface FunctionEnv {
  turnstileSecretKey: string;
  ipHashSalt: string;
  allowedOrigin: string;
  allowedHostname: string;
}

export interface RequestContext {
  body: Record<string, unknown>;
  ipHash: string;
}

export interface EndpointResult {
  status: number;
  body: unknown;
}

export interface EndpointOptions {
  env: FunctionEnv;
  fetch: typeof fetch;
  handle: (context: RequestContext) => Promise<EndpointResult>;
}

const MAX_BODY_CHARACTERS = 16_384;
const MAX_TOKEN_CHARACTERS = 2_048;
const ALLOWED_REQUEST_HEADERS = "authorization, apikey, content-type, x-client-info";

export function readFunctionEnv(read: (name: string) => string | undefined): FunctionEnv {
  const required = (name: string): string => {
    const value = read(name);
    if (!value) {
      throw new Error(`Missing Edge Function secret ${name}`);
    }
    return value;
  };

  return {
    turnstileSecretKey: required("TURNSTILE_SECRET_KEY"),
    ipHashSalt: required("IP_HASH_SALT"),
    allowedOrigin: required("ALLOWED_ORIGIN"),
    allowedHostname: required("ALLOWED_HOSTNAME"),
  };
}

function responseHeaders(request: Request, env: FunctionEnv): Headers {
  const headers = new Headers({
    "content-type": "application/json",
    "cache-control": "no-store",
    vary: "Origin",
  });
  if (request.headers.get("origin") === env.allowedOrigin) {
    headers.set("access-control-allow-origin", env.allowedOrigin);
    headers.set("access-control-allow-methods", "POST, OPTIONS");
    headers.set("access-control-allow-headers", ALLOWED_REQUEST_HEADERS);
  }
  return headers;
}

function jsonResponse(request: Request, env: FunctionEnv, status: number, body: unknown): Response {
  const headers = responseHeaders(request, env);
  if (status === 204) {
    return new Response(null, { status, headers });
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function errorResponse(request: Request, env: FunctionEnv, error: ApiError): Response {
  const body =
    error.field === undefined ? { error: error.code } : { error: error.code, field: error.field };
  return jsonResponse(request, env, HTTP_STATUS_BY_ERROR_CODE[error.code], body);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARACTERS) {
    throw new ApiError("INVALID_PAYLOAD");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ApiError("INVALID_PAYLOAD");
  }
  if (!isPlainObject(parsed)) {
    throw new ApiError("INVALID_PAYLOAD");
  }
  return parsed;
}

function takeTurnstileToken(body: Record<string, unknown>): {
  token: string;
  rest: Record<string, unknown>;
} {
  const { turnstile_token: token, ...rest } = body;
  if (typeof token !== "string" || token === "" || token.length > MAX_TOKEN_CHARACTERS) {
    throw new ApiError("INVALID_PAYLOAD", "turnstile_token");
  }
  return { token, rest };
}

async function runRequest(request: Request, options: EndpointOptions): Promise<EndpointResult> {
  const { env } = options;
  const { token, rest } = takeTurnstileToken(await readBody(request));
  const ip = clientIp(request.headers);

  await assertHumanVisitor({
    secret: env.turnstileSecretKey,
    token,
    clientIp: ip === "unknown" ? null : ip,
    allowedHostname: env.allowedHostname,
    fetchImpl: options.fetch,
  });

  return options.handle({ body: rest, ipHash: await hashClientIp(env.ipHashSalt, ip) });
}

function logUnexpected(error: unknown): void {
  if (error instanceof StoreError) {
    console.error("unhandled error", error.message);
    return;
  }
  console.error("unhandled error", error instanceof Error ? error.name : typeof error);
}

export function createEndpoint(options: EndpointOptions): (request: Request) => Promise<Response> {
  const { env } = options;

  return async (request) => {
    if (request.method === "OPTIONS") {
      return jsonResponse(request, env, 204, null);
    }
    if (request.method !== "POST") {
      return jsonResponse(request, env, 405, { error: "INVALID_PAYLOAD" });
    }

    try {
      const result = await runRequest(request, options);
      return jsonResponse(request, env, result.status, result.body);
    } catch (error) {
      if (error instanceof ApiError) {
        return errorResponse(request, env, error);
      }
      logUnexpected(error);
      return errorResponse(request, env, new ApiError("INTERNAL_ERROR"));
    }
  };
}
