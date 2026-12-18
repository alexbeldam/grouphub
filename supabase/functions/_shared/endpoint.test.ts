import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./error-codes.ts";
import {
  createEndpoint,
  type EndpointResult,
  type FunctionEnv,
  type RequestContext,
} from "./endpoint.ts";

const ENV: FunctionEnv = {
  turnstileSecretKey: "test-secret",
  ipHashSalt: "test-salt",
  allowedOrigin: "https://user.github.io",
  allowedHostname: "user.github.io",
};
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX";

interface SiteverifyReply {
  success: boolean;
  hostname?: string;
}

function siteverifyFetch(reply: SiteverifyReply) {
  return vi.fn<typeof fetch>(async () => Response.json(reply));
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("https://project.supabase.co/functions/v1/example", {
    method: "POST",
    headers: { "content-type": "application/json", origin: ENV.allowedOrigin, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function build(
  handle: (context: RequestContext) => Promise<EndpointResult> = async () => ({
    status: 200,
    body: { ok: true },
  }),
  fetchImpl: typeof fetch = siteverifyFetch({ success: true, hostname: ENV.allowedHostname }),
) {
  const handler = vi.fn(handle);
  return { endpoint: createEndpoint({ env: ENV, fetch: fetchImpl, handle: handler }), handler };
}

describe("CORS and method", () => {
  it("answers a preflight from the allowed origin", async () => {
    const { endpoint } = build();
    const response = await endpoint(
      new Request("https://project.supabase.co/functions/v1/example", {
        method: "OPTIONS",
        headers: { origin: ENV.allowedOrigin },
      }),
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(ENV.allowedOrigin);
    expect(response.headers.get("access-control-allow-methods")).toBe("POST, OPTIONS");
    expect(response.headers.get("access-control-allow-headers")).toContain("content-type");
  });

  it("gives a preflight from another origin no CORS headers", async () => {
    const { endpoint } = build();
    const response = await endpoint(
      new Request("https://project.supabase.co/functions/v1/example", {
        method: "OPTIONS",
        headers: { origin: "https://evil.example" },
      }),
    );
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("allows the origin only on responses to the allowed origin", async () => {
    const { endpoint } = build();
    const allowed = await endpoint(post({ turnstile_token: TOKEN }));
    const other = await endpoint(
      post({ turnstile_token: TOKEN }, { origin: "https://evil.example" }),
    );
    expect(allowed.headers.get("access-control-allow-origin")).toBe(ENV.allowedOrigin);
    expect(other.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("rejects methods other than POST", async () => {
    const { endpoint, handler } = build();
    const response = await endpoint(
      new Request("https://project.supabase.co/x", { method: "GET" }),
    );
    expect(response.status).toBe(405);
    expect(await response.json()).toEqual({ error: "INVALID_PAYLOAD" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("marks responses as not cacheable JSON", async () => {
    const { endpoint } = build();
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).toContain("application/json");
  });
});

describe("payload shape", () => {
  it.each([
    ["malformed JSON", "{not json"],
    ["an array", "[]"],
    ["a string", '"text"'],
    ["null", "null"],
    ["an oversized body", JSON.stringify({ turnstile_token: TOKEN, pad: "a".repeat(20_000) })],
  ])("rejects %s without calling Turnstile", async (_label, raw) => {
    const fetchImpl = siteverifyFetch({ success: true });
    const { endpoint, handler } = build(undefined, fetchImpl);
    const response = await endpoint(post(raw));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "INVALID_PAYLOAD" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();
  });

  it.each([[{}], [{ turnstile_token: "" }], [{ turnstile_token: 7 }]])(
    "rejects a missing or non-string token %j",
    async (body) => {
      const fetchImpl = siteverifyFetch({ success: true });
      const { endpoint } = build(undefined, fetchImpl);
      const response = await endpoint(post(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "INVALID_PAYLOAD", field: "turnstile_token" });
      expect(fetchImpl).not.toHaveBeenCalled();
    },
  );
});

describe("Turnstile verification", () => {
  it("sends the secret, the token and the client IP to siteverify", async () => {
    const fetchImpl = siteverifyFetch({ success: true, hostname: ENV.allowedHostname });
    const { endpoint } = build(undefined, fetchImpl);
    await endpoint(post({ turnstile_token: TOKEN }, { "cf-connecting-ip": "203.0.113.9" }));

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(SITEVERIFY_URL);
    expect(init?.method).toBe("POST");
    const form = new URLSearchParams(String(init?.body));
    expect(form.get("secret")).toBe(ENV.turnstileSecretKey);
    expect(form.get("response")).toBe(TOKEN);
    expect(form.get("remoteip")).toBe("203.0.113.9");
  });

  it("rejects a failed verification and never reaches the handler", async () => {
    const { endpoint, handler } = build(
      undefined,
      siteverifyFetch({ success: false, hostname: ENV.allowedHostname }),
    );
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "TURNSTILE_FAILED" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("rejects a token issued for a different hostname", async () => {
    const { endpoint, handler } = build(
      undefined,
      siteverifyFetch({ success: true, hostname: "evil.example" }),
    );
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "TURNSTILE_FAILED" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("rejects a successful verification that carries no hostname", async () => {
    const { endpoint } = build(undefined, siteverifyFetch({ success: true }));
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(await response.json()).toEqual({ error: "TURNSTILE_FAILED" });
  });

  it("reports INTERNAL_ERROR when siteverify is unreachable", async () => {
    const failing = vi.fn<typeof fetch>(async () => {
      throw new TypeError("network down");
    });
    const { endpoint, handler } = build(undefined, failing);
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "INTERNAL_ERROR" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("reports INTERNAL_ERROR when siteverify answers with a non-2xx status", async () => {
    const failing = vi.fn<typeof fetch>(async () => new Response("bad gateway", { status: 502 }));
    const { endpoint } = build(undefined, failing);
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.status).toBe(500);
  });
});

describe("handler context", () => {
  function expectedHash(ip: string): string {
    return createHash("sha256").update(`${ENV.ipHashSalt}${ip}`).digest("hex");
  }

  it("passes the body without the token and the salted IP hash", async () => {
    const { endpoint, handler } = build();
    await endpoint(
      post({ turnstile_token: TOKEN, group_id: "abc" }, { "cf-connecting-ip": "203.0.113.9" }),
    );
    expect(handler).toHaveBeenCalledWith({
      body: { group_id: "abc" },
      ipHash: expectedHash("203.0.113.9"),
    });
  });

  it("prefers cf-connecting-ip over x-forwarded-for", async () => {
    const { endpoint, handler } = build();
    await endpoint(
      post(
        { turnstile_token: TOKEN },
        { "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.1" },
      ),
    );
    expect(handler.mock.calls[0]?.[0].ipHash).toBe(expectedHash("203.0.113.9"));
  });

  it("uses the first x-forwarded-for entry when there is no cf-connecting-ip", async () => {
    const { endpoint, handler } = build();
    await endpoint(
      post({ turnstile_token: TOKEN }, { "x-forwarded-for": " 198.51.100.1 , 10.0.0.1" }),
    );
    expect(handler.mock.calls[0]?.[0].ipHash).toBe(expectedHash("198.51.100.1"));
  });

  it("never exposes the raw IP in the context", async () => {
    const { endpoint, handler } = build();
    await endpoint(post({ turnstile_token: TOKEN }, { "cf-connecting-ip": "203.0.113.9" }));
    expect(JSON.stringify(handler.mock.calls[0]?.[0])).not.toContain("203.0.113.9");
  });

  it("returns the handler result as the response", async () => {
    const { endpoint } = build(async () => ({ status: 201, body: { ok: true } }));
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
  });
});

describe("error mapping", () => {
  it.each([
    ["ALREADY_LISTED", 409],
    ["ALREADY_SUBMITTED", 409],
    ["RATE_LIMITED", 429],
    ["INVALID_PAYLOAD", 400],
    ["WRONG_LINK_TYPE", 400],
    ["GROUP_NOT_AVAILABLE", 404],
    ["NOT_FOUND", 404],
    ["GROUP_STATUS_CHANGED", 409],
  ] as const)("maps %s to HTTP %i with a stable body", async (code, status) => {
    const { endpoint } = build(async () => {
      throw new ApiError(code);
    });
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: code });
  });

  it("includes the offending field when the error names one", async () => {
    const { endpoint } = build(async () => {
      throw new ApiError("INVALID_PAYLOAD", "invite_code");
    });
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(await response.json()).toEqual({ error: "INVALID_PAYLOAD", field: "invite_code" });
  });

  it("hides unexpected failures behind INTERNAL_ERROR", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { endpoint } = build(async () => {
      throw new Error('relation "groups" does not exist, contact +5511912345678');
    });
    const response = await endpoint(post({ turnstile_token: TOKEN }));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "INTERNAL_ERROR" });
    expect(consoleError).toHaveBeenCalled();
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("+5511912345678");
    consoleError.mockRestore();
  });
});
