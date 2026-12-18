import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  submitExistingGroup,
  submitGroupIdea,
  type ExistingGroupInput,
  type GroupIdeaInput,
} from "@/services/suggestion";

const fetchMock = vi.fn<typeof fetch>();

const existing: ExistingGroupInput = {
  kind: "channel",
  groupName: "Canal da Computação",
  category: { categoryId: "3f8c9a52-1b7e-4c1d-9a63-0d2f5b7e8a10" },
  description: null,
  inviteCode: "AbCdEfGhIjKlMnOpQrStUv",
  contactWhatsapp: "+5531999998888",
};

const idea: GroupIdeaInput = {
  groupName: "Monitoria de Cálculo",
  category: { suggestedCategoryName: "Monitorias" },
  pitch: "Um grupo para combinar monitorias de cálculo entre os alunos.",
  contactWhatsapp: null,
};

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

describe("submitExistingGroup", () => {
  it("posts the contract payload to submit-suggestion", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { ok: true }));

    await submitExistingGroup(existing, "token-1");

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("http://api.test/functions/v1/submit-suggestion");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      apikey: "anon-key",
      authorization: "Bearer anon-key",
      "content-type": "application/json",
    });
    expect(sentBody()).toEqual({
      suggestion_type: "existing_group",
      kind: "channel",
      group_name: "Canal da Computação",
      category_id: "3f8c9a52-1b7e-4c1d-9a63-0d2f5b7e8a10",
      invite_code: "AbCdEfGhIjKlMnOpQrStUv",
      contact_whatsapp: "+5531999998888",
      is_content_attested: true,
      is_contact_consented: true,
      turnstile_token: "token-1",
    });
  });

  it("sends a proposed category name instead of an id and includes a filled description", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { ok: true }));

    await submitExistingGroup(
      {
        ...existing,
        category: { suggestedCategoryName: "Atléticas" },
        description: "Avisos do curso.",
      },
      "t",
    );

    const body = sentBody();
    expect(body["suggested_category_name"]).toBe("Atléticas");
    expect(body).not.toHaveProperty("category_id");
    expect(body["description"]).toBe("Avisos do curso.");
  });

  it("returns ok on success", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { ok: true }));

    await expect(submitExistingGroup(existing, "t")).resolves.toEqual({ ok: true });
  });
});

describe("submitGroupIdea", () => {
  it("sends a group idea without invite code or attestation and without a phone", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { ok: true }));

    await submitGroupIdea(idea, "token-2");

    expect(sentBody()).toEqual({
      suggestion_type: "group_idea",
      kind: "group",
      group_name: "Monitoria de Cálculo",
      suggested_category_name: "Monitorias",
      description: "Um grupo para combinar monitorias de cálculo entre os alunos.",
      is_contact_consented: false,
      turnstile_token: "token-2",
    });
  });

  it("sends the phone with consent when one was typed", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { ok: true }));

    await submitGroupIdea({ ...idea, contactWhatsapp: "+5531999998888" }, "t");

    expect(sentBody()).toMatchObject({
      contact_whatsapp: "+5531999998888",
      is_contact_consented: true,
    });
  });
});

describe("failures", () => {
  it.each([
    ["ALREADY_LISTED", 409],
    ["ALREADY_SUBMITTED", 409],
    ["RATE_LIMITED", 429],
    ["TURNSTILE_FAILED", 403],
    ["INVALID_PAYLOAD", 400],
    ["WRONG_LINK_TYPE", 400],
    ["INTERNAL_ERROR", 500],
  ])("returns the %s code from the server", async (code, status) => {
    fetchMock.mockResolvedValue(jsonResponse(status, { error: code }));

    await expect(submitExistingGroup(existing, "t")).resolves.toEqual({ ok: false, code });
  });

  it("returns NETWORK when the request cannot be made", async () => {
    fetchMock.mockRejectedValue(new TypeError("failed to fetch"));

    await expect(submitGroupIdea(idea, "t")).resolves.toEqual({ ok: false, code: "NETWORK" });
  });

  it("returns UNKNOWN for an unrecognised code or a malformed body", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(418, { error: "TEAPOT" }));
    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 502 }));

    await expect(submitExistingGroup(existing, "t")).resolves.toEqual({
      ok: false,
      code: "UNKNOWN",
    });
    await expect(submitExistingGroup(existing, "t")).resolves.toEqual({
      ok: false,
      code: "UNKNOWN",
    });
  });

  it("never writes to the console, whatever the outcome", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    fetchMock.mockResolvedValueOnce(jsonResponse(201, { ok: true }));
    fetchMock.mockResolvedValueOnce(jsonResponse(409, { error: "ALREADY_LISTED" }));
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));

    await submitExistingGroup(existing, "t");
    await submitExistingGroup(existing, "t");
    await submitExistingGroup(existing, "t");

    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });
});
