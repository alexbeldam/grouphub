import type { FormErrorCode } from "@/utils/apiErrors";
import { isFormErrorCode } from "@/utils/apiErrors";

export type SubmitFailureCode = FormErrorCode | "UNKNOWN";

export type SubmitResult = { ok: true } | { ok: false; code: SubmitFailureCode };

export type Payload = Record<string, string | boolean>;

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

export async function postToFunction(
  name: string,
  payload: Payload,
  turnstileToken: string,
): Promise<SubmitResult> {
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        authorization: `Bearer ${anonKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ ...payload, turnstile_token: turnstileToken }),
    });
  } catch {
    return { ok: false, code: "NETWORK" };
  }

  const body = await readJson(response);
  if (response.ok) {
    return { ok: true };
  }
  if (isRecord(body) && isFormErrorCode(body.error)) {
    return { ok: false, code: body.error };
  }
  return { ok: false, code: "UNKNOWN" };
}
