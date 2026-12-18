import { ApiError } from "./error-codes.ts";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export interface TurnstileCheck {
  secret: string;
  token: string;
  clientIp: string | null;
  allowedHostname: string;
  fetchImpl: typeof fetch;
}

interface SiteverifyReply {
  success?: boolean;
  hostname?: string;
}

async function requestVerdict(check: TurnstileCheck): Promise<SiteverifyReply> {
  const form = new URLSearchParams({ secret: check.secret, response: check.token });
  if (check.clientIp !== null) {
    form.set("remoteip", check.clientIp);
  }

  const response = await check.fetchImpl(SITEVERIFY_URL, { method: "POST", body: form });
  if (!response.ok) {
    throw new ApiError("INTERNAL_ERROR");
  }
  return (await response.json()) as SiteverifyReply;
}

export async function assertHumanVisitor(check: TurnstileCheck): Promise<void> {
  const verdict = await requestVerdict(check);
  if (verdict.success !== true || verdict.hostname !== check.allowedHostname) {
    throw new ApiError("TURNSTILE_FAILED");
  }
}
