import { describe, expect, it, vi } from "vitest";
import type { ApiError } from "../_shared/error-codes.ts";
import {
  createSubmitSuggestionHandler,
  type InsertOutcome,
  type NewSubmission,
  type SuggestionStore,
} from "./handler.ts";

const CATEGORY_ID = "3f2b8c1e-5d4a-4b7e-9c1d-2a6f8e0b4c7d";
const GROUP_CODE = "Ab3dEfGh1JkLmN0pQrStUv";
const CHANNEL_CODE = "0029VaAbCdEf_gHiJkLmN-1";
const PHONE = "+5511912345678";
const IP_HASH = "hashed-ip";

interface StoreOptions {
  listed?: boolean;
  pending?: boolean;
  outcome?: InsertOutcome;
}

function fakeStore({ listed = false, pending = false, outcome = "inserted" }: StoreOptions = {}) {
  const inserted: NewSubmission[] = [];
  const store: SuggestionStore = {
    isInviteCodeListed: vi.fn(async () => listed),
    isInviteCodePending: vi.fn(async () => pending),
    insertSubmission: vi.fn(async (row) => {
      inserted.push(row);
      return outcome;
    }),
  };
  return { store, inserted };
}

const existingGroup = (overrides: Record<string, unknown> = {}) => ({
  suggestion_type: "existing_group",
  kind: "group",
  category_id: CATEGORY_ID,
  group_name: "  Calculo I 2026  ",
  description: "Grupo da turma de Calculo I",
  invite_code: `https://chat.whatsapp.com/${GROUP_CODE}`,
  is_content_attested: true,
  contact_whatsapp: PHONE,
  is_contact_consented: true,
  ...overrides,
});

const groupIdea = (overrides: Record<string, unknown> = {}) => ({
  suggestion_type: "group_idea",
  suggested_category_name: " Monitoria ",
  group_name: "Monitoria de Fisica",
  description: "Um grupo para marcar monitorias de Fisica entre veteranos e calouros",
  contact_whatsapp: PHONE,
  is_contact_consented: true,
  ...overrides,
});

async function submit(body: Record<string, unknown>, options: StoreOptions = {}) {
  const { store, inserted } = fakeStore(options);
  const handle = createSubmitSuggestionHandler(store);
  const result = await handle({ body, ipHash: IP_HASH });
  return { result, inserted, store };
}

async function rejectionOf(body: Record<string, unknown>, options: StoreOptions = {}) {
  const { store, inserted } = fakeStore(options);
  const handle = createSubmitSuggestionHandler(store);
  try {
    await handle({ body, ipHash: IP_HASH });
  } catch (error) {
    return { error: error as ApiError, inserted, store };
  }
  throw new Error("expected a rejection");
}

describe("existing group suggestions", () => {
  it("stores a normalised row and answers 201 without echoing data", async () => {
    const { result, inserted } = await submit(existingGroup());
    expect(result).toEqual({ status: 201, body: { ok: true } });
    expect(inserted).toEqual([
      {
        kind: "group",
        categoryId: CATEGORY_ID,
        suggestedCategoryName: null,
        suggestionType: "existing_group",
        groupName: "Calculo I 2026",
        description: "Grupo da turma de Calculo I",
        inviteCode: GROUP_CODE,
        isContentAttested: true,
        contactWhatsapp: PHONE,
        isContactConsented: true,
        ipHash: IP_HASH,
      },
    ]);
  });

  it("defaults the kind to group when omitted", async () => {
    const { inserted } = await submit(existingGroup({ kind: undefined }));
    expect(inserted[0]?.kind).toBe("group");
  });

  it("accepts a channel with a channel link", async () => {
    const { inserted } = await submit(
      existingGroup({
        kind: "channel",
        invite_code: `https://whatsapp.com/channel/${CHANNEL_CODE}`,
      }),
    );
    expect(inserted[0]).toMatchObject({ kind: "channel", inviteCode: CHANNEL_CODE });
  });

  it("accepts a proposed category name instead of a category id", async () => {
    const { inserted } = await submit(
      existingGroup({ category_id: undefined, suggested_category_name: "  Esportes " }),
    );
    expect(inserted[0]).toMatchObject({ categoryId: null, suggestedCategoryName: "Esportes" });
  });

  it("stores an empty description as null", async () => {
    const { inserted } = await submit(existingGroup({ description: "   " }));
    expect(inserted[0]?.description).toBeNull();
  });

  it("rejects a link of the other kind with WRONG_LINK_TYPE", async () => {
    const { error, inserted } = await rejectionOf(
      existingGroup({ kind: "channel", invite_code: `https://chat.whatsapp.com/${GROUP_CODE}` }),
    );
    expect(error.code).toBe("WRONG_LINK_TYPE");
    expect(inserted).toEqual([]);
  });

  it.each([
    ["missing invite code", { invite_code: undefined }, "invite_code"],
    ["garbage invite code", { invite_code: "nope" }, "invite_code"],
    ["non-string invite code", { invite_code: 12 }, "invite_code"],
    ["unknown kind", { kind: "community" }, "kind"],
    ["consent missing", { is_contact_consented: undefined }, "is_contact_consented"],
    ["consent false", { is_contact_consented: false }, "is_contact_consented"],
    ["non-boolean consent", { is_contact_consented: "yes" }, "is_contact_consented"],
    ["attestation false", { is_content_attested: false }, "is_content_attested"],
    ["attestation missing", { is_content_attested: undefined }, "is_content_attested"],
    ["short name", { group_name: "ab" }, "group_name"],
    ["long name", { group_name: "a".repeat(101) }, "group_name"],
    ["short description", { description: "curto" }, "description"],
    ["long description", { description: "a".repeat(301) }, "description"],
    [
      "missing phone",
      { contact_whatsapp: undefined, is_contact_consented: false },
      "contact_whatsapp",
    ],
    ["blank phone", { contact_whatsapp: "  ", is_contact_consented: false }, "contact_whatsapp"],
    ["local phone format", { contact_whatsapp: "(11) 91234-5678" }, "contact_whatsapp"],
    ["unknown type", { suggestion_type: "other" }, "suggestion_type"],
  ])("rejects %s", async (_label, overrides, field) => {
    const { error, inserted } = await rejectionOf(existingGroup(overrides));
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe(field);
    expect(inserted).toEqual([]);
  });

  it.each([
    ["a landline", "+553133334444", "LANDLINE_NUMBER"],
    ["a mobile without the 9", "+553199998888", "MISSING_NINTH_DIGIT"],
  ])("rejects %s with its own code and stores nothing", async (_label, phone, code) => {
    const { error, inserted } = await rejectionOf(existingGroup({ contact_whatsapp: phone }));

    expect(error.code).toBe(code);
    expect(error.field).toBe("contact_whatsapp");
    expect(inserted).toEqual([]);
  });

  it.each([
    ["both category fields", { suggested_category_name: "Esportes" }],
    ["neither category field", { category_id: undefined }],
    ["a malformed category id", { category_id: "abc" }],
    ["a too short proposed category", { category_id: undefined, suggested_category_name: "a" }],
    [
      "a too long proposed category",
      { category_id: undefined, suggested_category_name: "a".repeat(51) },
    ],
  ])("rejects %s on the category field", async (_label, overrides) => {
    const { error } = await rejectionOf(existingGroup(overrides));
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe("category_id");
  });

  it("rejects a code that is already listed without touching the pending queue or inserting", async () => {
    const { error, inserted, store } = await rejectionOf(existingGroup(), { listed: true });
    expect(error.code).toBe("ALREADY_LISTED");
    expect(inserted).toEqual([]);
    expect(store.isInviteCodeListed).toHaveBeenCalledWith(GROUP_CODE);
  });

  it("rejects a code that is already pending", async () => {
    const { error, inserted } = await rejectionOf(existingGroup(), { pending: true });
    expect(error.code).toBe("ALREADY_SUBMITTED");
    expect(inserted).toEqual([]);
  });

  it("prefers ALREADY_LISTED when the code is both listed and pending", async () => {
    const { error } = await rejectionOf(existingGroup(), { listed: true, pending: true });
    expect(error.code).toBe("ALREADY_LISTED");
  });

  it.each([
    ["duplicate_invite_code", "ALREADY_SUBMITTED", undefined],
    ["rate_limited", "RATE_LIMITED", undefined],
    ["unknown_category", "INVALID_PAYLOAD", "category_id"],
  ] as const)("maps the insert outcome %s to %s", async (outcome, code, field) => {
    const { error } = await rejectionOf(existingGroup(), { outcome });
    expect(error.code).toBe(code);
    expect(error.field).toBe(field);
  });
});

describe("group idea suggestions", () => {
  it("stores an idea without invite code, role or attestation", async () => {
    const { result, inserted, store } = await submit(groupIdea());
    expect(result).toEqual({ status: 201, body: { ok: true } });
    expect(inserted).toEqual([
      {
        kind: "group",
        categoryId: null,
        suggestedCategoryName: "Monitoria",
        suggestionType: "group_idea",
        groupName: "Monitoria de Fisica",
        description: "Um grupo para marcar monitorias de Fisica entre veteranos e calouros",
        inviteCode: null,
        isContentAttested: false,
        contactWhatsapp: PHONE,
        isContactConsented: true,
        ipHash: IP_HASH,
      },
    ]);
    expect(store.isInviteCodeListed).not.toHaveBeenCalled();
    expect(store.isInviteCodePending).not.toHaveBeenCalled();
  });

  it("ignores an invite code sent with an idea", async () => {
    const { inserted } = await submit(groupIdea({ invite_code: GROUP_CODE }));
    expect(inserted[0]?.inviteCode).toBeNull();
  });

  it("stores an idea without contact and consent", async () => {
    const { inserted } = await submit(
      groupIdea({ contact_whatsapp: undefined, is_contact_consented: undefined }),
    );
    expect(inserted[0]).toMatchObject({ contactWhatsapp: null, isContactConsented: false });
  });

  it("stores a blank idea contact as null", async () => {
    const { inserted } = await submit(
      groupIdea({ contact_whatsapp: "  ", is_contact_consented: false }),
    );
    expect(inserted[0]).toMatchObject({ contactWhatsapp: null, isContactConsented: false });
  });

  it.each([
    ["a number without consent", { is_contact_consented: undefined }, "is_contact_consented"],
    ["a number with consent false", { is_contact_consented: false }, "is_contact_consented"],
    [
      "consent without a number",
      { contact_whatsapp: undefined, is_contact_consented: true },
      "is_contact_consented",
    ],
    ["a local number", { contact_whatsapp: "11912345678" }, "contact_whatsapp"],
    ["an admin declaration", { is_content_attested: true }, "is_content_attested"],
  ])("rejects an idea with %s", async (_label, overrides, field) => {
    const { error, inserted } = await rejectionOf(groupIdea(overrides));
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe(field);
    expect(inserted).toEqual([]);
  });

  it("rejects the channel kind, which ideas do not support", async () => {
    const { error } = await rejectionOf(groupIdea({ kind: "channel" }));
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe("kind");
  });

  it.each([
    ["missing pitch", { description: undefined }],
    ["blank pitch", { description: "  " }],
    ["pitch under 20 characters", { description: "a".repeat(19) }],
    ["pitch over 300 characters", { description: "a".repeat(301) }],
  ])("rejects %s", async (_label, overrides) => {
    const { error } = await rejectionOf(groupIdea(overrides));
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe("description");
  });

  it("accepts a pitch of exactly 20 characters", async () => {
    const { inserted } = await submit(groupIdea({ description: "a".repeat(20) }));
    expect(inserted).toHaveLength(1);
  });
});
