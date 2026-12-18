import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inviteErrorKey, requestInvite } from "@/services/invite";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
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
});

describe("requestInvite", () => {
  it("posts the group id and token to the get-invite function", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { invite_url: "https://x.test/abc" }));

    await requestInvite("group-1", "token-1");

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("http://api.test/functions/v1/get-invite");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      apikey: "anon-key",
      authorization: "Bearer anon-key",
      "content-type": "application/json",
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      group_id: "group-1",
      turnstile_token: "token-1",
    });
  });

  it("returns the invite url on success", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { invite_url: "https://x.test/abc" }));

    await expect(requestInvite("g", "t")).resolves.toEqual({
      ok: true,
      url: "https://x.test/abc",
    });
  });

  it.each([
    [403, "TURNSTILE_FAILED"],
    [429, "RATE_LIMITED"],
    [404, "GROUP_NOT_AVAILABLE"],
  ] as const)("maps the %s %s error to its own reason", async (status, code) => {
    fetchMock.mockResolvedValue(jsonResponse(status, { error: code }));

    await expect(requestInvite("g", "t")).resolves.toEqual({ ok: false, reason: code });
  });

  it.each([
    ["INTERNAL_ERROR", 500],
    ["INVALID_PAYLOAD", 400],
    ["SOMETHING_NEW", 418],
  ])("maps the unrecognized %s error to the generic reason", async (code, status) => {
    fetchMock.mockResolvedValue(jsonResponse(status, { error: code }));

    await expect(requestInvite("g", "t")).resolves.toEqual({ ok: false, reason: "UNKNOWN" });
  });

  it("maps a non JSON error body to the generic reason", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502 }));

    await expect(requestInvite("g", "t")).resolves.toEqual({ ok: false, reason: "UNKNOWN" });
  });

  it("maps a success body without an invite url to the generic reason", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await expect(requestInvite("g", "t")).resolves.toEqual({ ok: false, reason: "UNKNOWN" });
  });

  it("maps a rejected fetch to the network reason", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(requestInvite("g", "t")).resolves.toEqual({ ok: false, reason: "NETWORK" });
  });
});

describe("inviteErrorKey", () => {
  it.each([
    ["TURNSTILE_FAILED", "joinError.turnstileFailed"],
    ["RATE_LIMITED", "joinError.rateLimited"],
    ["GROUP_NOT_AVAILABLE", "joinError.groupNotAvailable"],
    ["NETWORK", "joinError.network"],
    ["UNKNOWN", "joinError.generic"],
  ] as const)("maps %s to %s", (reason, key) => {
    expect(inviteErrorKey(reason)).toBe(key);
  });
});
