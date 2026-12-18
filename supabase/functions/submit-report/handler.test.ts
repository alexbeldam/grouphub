import { describe, expect, it, vi } from "vitest";
import type { GroupStatus, ListingKind, ReportReason } from "../_shared/domain.ts";
import type { ApiError } from "../_shared/error-codes.ts";
import {
  createSubmitReportHandler,
  type NewReport,
  type ReportInsertOutcome,
  type ReportStore,
  type ReportTarget,
} from "./handler.ts";

const GROUP_ID = "3f2b8c1e-5d4a-4b7e-9c1d-2a6f8e0b4c7d";
const GROUP_CODE = "Ab3dEfGh1JkLmN0pQrStUv";
const CHANNEL_CODE = "0029VaAbCdEf_gHiJkLmN-1";
const PHONE = "+5511912345678";
const IP_HASH = "hashed-ip";

interface StoreOptions {
  target?: ReportTarget | null;
  listed?: boolean;
  outcome?: ReportInsertOutcome;
}

const target = (status: GroupStatus, kind: ListingKind = "group"): ReportTarget => ({
  status,
  kind,
});

function fakeStore({
  target: found = target("active"),
  listed = false,
  outcome = "inserted",
}: StoreOptions = {}) {
  const inserted: NewReport[] = [];
  const store: ReportStore = {
    findReportTarget: vi.fn(async (id) => (id === GROUP_ID ? found : null)),
    isInviteCodeListed: vi.fn(async () => listed),
    insertReport: vi.fn(async (report) => {
      inserted.push(report);
      return outcome;
    }),
  };
  return { store, inserted };
}

async function submit(body: Record<string, unknown>, options: StoreOptions = {}) {
  const { store, inserted } = fakeStore(options);
  const result = await createSubmitReportHandler(store)({ body, ipHash: IP_HASH });
  return { result, inserted, store };
}

async function rejectionOf(body: Record<string, unknown>, options: StoreOptions = {}) {
  const { store, inserted } = fakeStore(options);
  try {
    await createSubmitReportHandler(store)({ body, ipHash: IP_HASH });
  } catch (error) {
    return { error: error as ApiError, inserted, store };
  }
  throw new Error("expected a rejection");
}

const report = (reason: ReportReason, extra: Record<string, unknown> = {}) => ({
  group_id: GROUP_ID,
  reason,
  ...extra,
});

describe("payload basics", () => {
  it.each([
    ["missing group_id", { reason: "full" }, "group_id"],
    ["malformed group_id", { group_id: "abc", reason: "full" }, "group_id"],
    ["missing reason", { group_id: GROUP_ID }, "reason"],
    ["unknown reason", { group_id: GROUP_ID, reason: "spam" }, "reason"],
  ])("rejects %s", async (_label, body, field) => {
    const { error } = await rejectionOf(body);
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe(field);
  });

  it("answers 201 without echoing data", async () => {
    const { result } = await submit(report("full"));
    expect(result).toEqual({ status: 201, body: { ok: true } });
  });
});

describe("target availability", () => {
  it.each(["broken_link", "full", "not_full", "abusive", "admin_takedown"] as const)(
    "answers GROUP_NOT_AVAILABLE for a missing group on %s",
    async (reason) => {
      const { error, inserted } = await rejectionOf(report(reason), { target: null });
      expect(error.code).toBe("GROUP_NOT_AVAILABLE");
      expect(inserted).toEqual([]);
    },
  );

  it.each(["broken_link", "full", "not_full", "abusive", "admin_takedown"] as const)(
    "answers GROUP_NOT_AVAILABLE for a soft deleted group on %s",
    async (reason) => {
      const { error } = await rejectionOf(report(reason), { target: target("soft_deleted") });
      expect(error.code).toBe("GROUP_NOT_AVAILABLE");
    },
  );

  it("maps an insert against a vanished group to GROUP_NOT_AVAILABLE", async () => {
    const { error } = await rejectionOf(report("full"), { outcome: "unknown_group" });
    expect(error.code).toBe("GROUP_NOT_AVAILABLE");
  });
});

describe("reason and status consistency", () => {
  it.each([
    ["full", target("active")],
    ["not_full", target("full")],
    ["broken_link", target("active")],
    ["broken_link", target("full")],
    ["broken_link", target("link_broken")],
    ["broken_link", target("active", "channel")],
    ["abusive", target("link_broken")],
    ["abusive", target("active", "channel")],
  ] as const)("accepts %s for %j", async (reason, listing) => {
    const { inserted } = await submit(report(reason), { target: listing });
    expect(inserted).toHaveLength(1);
  });

  it("accepts an admin takedown for every non soft deleted status", async () => {
    for (const status of ["active", "full", "link_broken"] as const) {
      const { inserted } = await submit(
        report("admin_takedown", {
          is_group_admin: true,
          contact_whatsapp: PHONE,
          is_contact_consented: true,
          details: "Sou admin e quero remover o grupo",
        }),
        { target: target(status) },
      );
      expect(inserted).toHaveLength(1);
    }
  });

  it.each([
    ["full", target("full")],
    ["full", target("link_broken")],
    ["full", target("active", "channel")],
    ["not_full", target("active")],
    ["not_full", target("link_broken")],
    ["not_full", target("active", "channel")],
  ] as const)("answers GROUP_STATUS_CHANGED for %s against %j", async (reason, listing) => {
    const { error, inserted } = await rejectionOf(report(reason), { target: listing });
    expect(error.code).toBe("GROUP_STATUS_CHANGED");
    expect(inserted).toEqual([]);
  });
});

describe("broken link reports", () => {
  it("stores a flag without a new link and drops any contact", async () => {
    const { inserted } = await submit(
      report("broken_link", { contact_whatsapp: PHONE, is_contact_consented: true }),
    );
    expect(inserted).toEqual([
      {
        groupId: GROUP_ID,
        reason: "broken_link",
        newInviteCode: null,
        isGroupAdmin: false,
        details: null,
        contactWhatsapp: null,
        isContactConsented: false,
        ipHash: IP_HASH,
      },
    ]);
  });

  it("extracts the new code from a link and keeps the optional contact", async () => {
    const { inserted } = await submit(
      report("broken_link", {
        new_invite_code: ` https://chat.whatsapp.com/${GROUP_CODE} `,
        contact_whatsapp: PHONE,
        is_contact_consented: true,
      }),
    );
    expect(inserted[0]).toMatchObject({ newInviteCode: GROUP_CODE, contactWhatsapp: PHONE });
  });

  it("accepts a missing contact alongside a new code", async () => {
    const { inserted } = await submit(report("broken_link", { new_invite_code: GROUP_CODE }));
    expect(inserted[0]).toMatchObject({ newInviteCode: GROUP_CODE, contactWhatsapp: null });
  });

  it("validates the new code against the listing kind", async () => {
    const { inserted } = await submit(report("broken_link", { new_invite_code: CHANNEL_CODE }), {
      target: target("link_broken", "channel"),
    });
    expect(inserted[0]?.newInviteCode).toBe(CHANNEL_CODE);
  });

  it("rejects a link of the other kind with WRONG_LINK_TYPE", async () => {
    const { error } = await rejectionOf(
      report("broken_link", { new_invite_code: `https://whatsapp.com/channel/${CHANNEL_CODE}` }),
    );
    expect(error.code).toBe("WRONG_LINK_TYPE");
    expect(error.field).toBe("new_invite_code");
  });

  it("rejects a malformed new code", async () => {
    const { error } = await rejectionOf(report("broken_link", { new_invite_code: "nope" }));
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe("new_invite_code");
  });

  it("rejects a new code that is already listed", async () => {
    const { error, inserted, store } = await rejectionOf(
      report("broken_link", { new_invite_code: GROUP_CODE }),
      { listed: true },
    );
    expect(error.code).toBe("ALREADY_LISTED");
    expect(inserted).toEqual([]);
    expect(store.isInviteCodeListed).toHaveBeenCalledWith(GROUP_CODE);
  });

  it("treats a blank new code as not provided", async () => {
    const { inserted, store } = await submit(report("broken_link", { new_invite_code: "  " }));
    expect(inserted[0]?.newInviteCode).toBeNull();
    expect(store.isInviteCodeListed).not.toHaveBeenCalled();
  });

  it("rejects a malformed contact", async () => {
    const { error } = await rejectionOf(
      report("broken_link", {
        new_invite_code: GROUP_CODE,
        contact_whatsapp: "11912345678",
        is_contact_consented: true,
      }),
    );
    expect(error.field).toBe("contact_whatsapp");
  });
});

describe("abusive content reports", () => {
  it("stores optional details and contact", async () => {
    const { inserted } = await submit(
      report("abusive", {
        details: "  Conteudo ofensivo no grupo  ",
        contact_whatsapp: PHONE,
        is_contact_consented: true,
      }),
    );
    expect(inserted[0]).toMatchObject({
      reason: "abusive",
      details: "Conteudo ofensivo no grupo",
      contactWhatsapp: PHONE,
      isGroupAdmin: false,
    });
  });

  it("stores nulls for blank optional values", async () => {
    const { inserted } = await submit(
      report("abusive", { details: "   ", contact_whatsapp: "", is_contact_consented: false }),
    );
    expect(inserted[0]).toMatchObject({ details: null, contactWhatsapp: null });
  });

  it.each([["curto"], ["a".repeat(301)]])("rejects details %j", async (details) => {
    const { error } = await rejectionOf(report("abusive", { details }));
    expect(error.field).toBe("details");
  });
});

describe("contact consent", () => {
  it.each([
    ["broken_link", { new_invite_code: GROUP_CODE }],
    ["abusive", {}],
  ] as const)("rejects a %s number without consent", async (reason, extra) => {
    const { error, inserted } = await rejectionOf(
      report(reason, { ...extra, contact_whatsapp: PHONE }),
    );
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe("is_contact_consented");
    expect(inserted).toEqual([]);
  });

  it.each([
    ["broken_link", { new_invite_code: GROUP_CODE }],
    ["abusive", {}],
  ] as const)("rejects %s consent without a number", async (reason, extra) => {
    const { error } = await rejectionOf(report(reason, { ...extra, is_contact_consented: true }));
    expect(error.field).toBe("is_contact_consented");
  });
});

describe("admin takedown claims", () => {
  const claim = (overrides: Record<string, unknown> = {}) =>
    report("admin_takedown", {
      is_group_admin: true,
      contact_whatsapp: PHONE,
      is_contact_consented: true,
      details: "Sou admin e quero remover o grupo",
      ...overrides,
    });

  it("stores the claim with contact and details", async () => {
    const { inserted } = await submit(claim());
    expect(inserted[0]).toEqual({
      groupId: GROUP_ID,
      reason: "admin_takedown",
      newInviteCode: null,
      isGroupAdmin: true,
      details: "Sou admin e quero remover o grupo",
      contactWhatsapp: PHONE,
      isContactConsented: true,
      ipHash: IP_HASH,
    });
  });

  it.each([
    ["unchecked admin box", { is_group_admin: false }, "is_group_admin"],
    ["missing admin box", { is_group_admin: undefined }, "is_group_admin"],
    [
      "missing contact",
      { contact_whatsapp: undefined, is_contact_consented: false },
      "contact_whatsapp",
    ],
    ["blank contact", { contact_whatsapp: " ", is_contact_consented: false }, "contact_whatsapp"],
    ["missing consent", { is_contact_consented: undefined }, "is_contact_consented"],
    ["consent false", { is_contact_consented: false }, "is_contact_consented"],
    ["missing details", { details: undefined }, "details"],
    ["short details", { details: "curto" }, "details"],
  ])("rejects %s", async (_label, overrides, field) => {
    const { error, inserted } = await rejectionOf(claim(overrides));
    expect(error.code).toBe("INVALID_PAYLOAD");
    expect(error.field).toBe(field);
    expect(inserted).toEqual([]);
  });
});

describe("reasons that take no extra fields", () => {
  it.each(["full", "not_full"] as const)("drops stray fields on %s", async (reason) => {
    const { inserted } = await submit(
      report(reason, {
        new_invite_code: GROUP_CODE,
        details: "Alguma coisa que nao deveria ser guardada",
        contact_whatsapp: PHONE,
        is_group_admin: true,
      }),
      { target: target(reason === "full" ? "active" : "full") },
    );
    expect(inserted[0]).toEqual({
      groupId: GROUP_ID,
      reason,
      newInviteCode: null,
      isGroupAdmin: false,
      details: null,
      contactWhatsapp: null,
      isContactConsented: false,
      ipHash: IP_HASH,
    });
  });

  it("drops a new code sent with a reason other than broken_link", async () => {
    const { inserted, store } = await submit(report("abusive", { new_invite_code: GROUP_CODE }));
    expect(inserted[0]?.newInviteCode).toBeNull();
    expect(store.isInviteCodeListed).not.toHaveBeenCalled();
  });
});

describe("insert outcomes", () => {
  it("maps a rate limit rejection to RATE_LIMITED", async () => {
    const { error } = await rejectionOf(report("full"), { outcome: "rate_limited" });
    expect(error.code).toBe("RATE_LIMITED");
  });
});
