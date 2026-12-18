import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { submitReport, type ReportInput } from "@/services/report";

const fetchMock = vi.fn<typeof fetch>();

const GROUP_ID = "3f8c9a52-1b7e-4c1d-9a63-0d2f5b7e8a10";
const CODE = "AbCdEfGhIjKlMnOpQrStUv";
const PHONE = "+5531999998888";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function sentBody(): Record<string, unknown> {
  const [, init] = fetchMock.mock.calls[0] ?? [];
  return JSON.parse(String(init?.body));
}

async function send(input: ReportInput) {
  fetchMock.mockResolvedValue(jsonResponse(201, { ok: true }));
  return submitReport(input, "token-1");
}

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "http://api.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("submitReport payloads", () => {
  it("posts to submit-report with the anon key and the Turnstile token", async () => {
    await send({ reason: "full", groupId: GROUP_ID });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("http://api.test/functions/v1/submit-report");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      apikey: "anon-key",
      authorization: "Bearer anon-key",
    });
    expect(sentBody()).toEqual({ group_id: GROUP_ID, reason: "full", turnstile_token: "token-1" });
  });

  it("sends not_full with no extra fields", async () => {
    await send({ reason: "not_full", groupId: GROUP_ID });

    expect(sentBody()).toEqual({
      group_id: GROUP_ID,
      reason: "not_full",
      turnstile_token: "token-1",
    });
  });

  it("flags a broken link without extras when the user has no new link", async () => {
    await send({ reason: "broken_link", groupId: GROUP_ID, newInviteCode: null, contact: null });

    expect(sentBody()).toEqual({
      group_id: GROUP_ID,
      reason: "broken_link",
      turnstile_token: "token-1",
    });
  });

  it("sends only the invite code, plus the phone with its consent when given", async () => {
    await send({ reason: "broken_link", groupId: GROUP_ID, newInviteCode: CODE, contact: PHONE });

    expect(sentBody()).toEqual({
      group_id: GROUP_ID,
      reason: "broken_link",
      new_invite_code: CODE,
      contact_whatsapp: PHONE,
      is_contact_consented: true,
      turnstile_token: "token-1",
    });
  });

  it("omits the phone and consent when the new link comes without a number", async () => {
    await send({ reason: "broken_link", groupId: GROUP_ID, newInviteCode: CODE, contact: null });

    const body = sentBody();
    expect(body).not.toHaveProperty("contact_whatsapp");
    expect(body).not.toHaveProperty("is_contact_consented");
  });

  it("omits empty optionals for an abuse report", async () => {
    await send({ reason: "abusive", groupId: GROUP_ID, details: null, contact: null });

    expect(sentBody()).toEqual({
      group_id: GROUP_ID,
      reason: "abusive",
      turnstile_token: "token-1",
    });
  });

  it("sends the details and the phone with consent for an abuse report", async () => {
    await send({
      reason: "abusive",
      groupId: GROUP_ID,
      details: "Mensagens de spam toda hora",
      contact: PHONE,
    });

    expect(sentBody()).toEqual({
      group_id: GROUP_ID,
      reason: "abusive",
      details: "Mensagens de spam toda hora",
      contact_whatsapp: PHONE,
      is_contact_consented: true,
      turnstile_token: "token-1",
    });
  });

  it("sends the admin claim, phone, consent and reason for a takedown", async () => {
    await send({
      reason: "admin_takedown",
      groupId: GROUP_ID,
      details: "Não uso mais este grupo",
      contact: PHONE,
    });

    expect(sentBody()).toEqual({
      group_id: GROUP_ID,
      reason: "admin_takedown",
      is_group_admin: true,
      details: "Não uso mais este grupo",
      contact_whatsapp: PHONE,
      is_contact_consented: true,
      turnstile_token: "token-1",
    });
  });
});

describe("submitReport results", () => {
  it("returns ok on success", async () => {
    expect(await send({ reason: "full", groupId: GROUP_ID })).toEqual({ ok: true });
  });

  it.each(["RATE_LIMITED", "GROUP_STATUS_CHANGED", "WRONG_LINK_TYPE", "TURNSTILE_FAILED"])(
    "returns the stable %s code",
    async (code) => {
      fetchMock.mockResolvedValue(jsonResponse(400, { error: code }));

      expect(await submitReport({ reason: "full", groupId: GROUP_ID }, "t")).toEqual({
        ok: false,
        code,
      });
    },
  );

  it("returns NETWORK when the request fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));

    expect(await submitReport({ reason: "full", groupId: GROUP_ID }, "t")).toEqual({
      ok: false,
      code: "NETWORK",
    });
  });

  it("returns UNKNOWN for an unrecognised error code", async () => {
    fetchMock.mockResolvedValue(jsonResponse(500, { error: "SOMETHING_NEW" }));

    expect(await submitReport({ reason: "full", groupId: GROUP_ID }, "t")).toEqual({
      ok: false,
      code: "UNKNOWN",
    });
  });

  it("never logs the phone number", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    fetchMock.mockRejectedValue(new TypeError("offline"));

    await submitReport(
      {
        reason: "admin_takedown",
        groupId: GROUP_ID,
        details: "Não uso mais este grupo",
        contact: PHONE,
      },
      "t",
    );

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
