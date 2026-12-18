export const INVITE_FAILURES = [
  "TURNSTILE_FAILED",
  "RATE_LIMITED",
  "GROUP_NOT_AVAILABLE",
  "NETWORK",
  "UNKNOWN",
] as const;

export type InviteFailure = (typeof INVITE_FAILURES)[number];

export type InviteResult = { ok: true; url: string } | { ok: false; reason: InviteFailure };

const ERROR_KEY_BY_FAILURE: Record<InviteFailure, string> = {
  TURNSTILE_FAILED: "joinError.turnstileFailed",
  RATE_LIMITED: "joinError.rateLimited",
  GROUP_NOT_AVAILABLE: "joinError.groupNotAvailable",
  NETWORK: "joinError.network",
  UNKNOWN: "joinError.generic",
};

const SERVER_FAILURES: readonly string[] = [
  "TURNSTILE_FAILED",
  "RATE_LIMITED",
  "GROUP_NOT_AVAILABLE",
];

function isServerFailure(code: unknown): code is InviteFailure {
  return typeof code === "string" && SERVER_FAILURES.includes(code);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function inviteErrorKey(reason: InviteFailure): string {
  return ERROR_KEY_BY_FAILURE[reason];
}

export async function requestInvite(
  groupId: string,
  turnstileToken: string,
): Promise<InviteResult> {
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-invite`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        authorization: `Bearer ${anonKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ group_id: groupId, turnstile_token: turnstileToken }),
    });
  } catch {
    return { ok: false, reason: "NETWORK" };
  }

  const body = await readJson(response);
  if (!isRecord(body)) {
    return { ok: false, reason: "UNKNOWN" };
  }

  if (response.ok && typeof body.invite_url === "string") {
    return { ok: true, url: body.invite_url };
  }

  return { ok: false, reason: isServerFailure(body.error) ? body.error : "UNKNOWN" };
}
