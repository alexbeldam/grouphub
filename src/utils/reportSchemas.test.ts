import { describe, expect, it } from "vitest";
import {
  createReportSchema,
  emptyReportValues,
  reasonsFor,
  toReportInput,
  type ReportFormValues,
  type ReportTarget,
} from "./reportSchemas";

const GROUP_CODE = "AbCdEfGhIjKlMnOpQrStUv";
const CHANNEL_CODE = "0029VaAbCdEfGhIjKlMnOp_-";
const PHONE = "+5531999999999";
const DETAILS = "Mensagens de spam o tempo todo";

const activeGroup = { id: "g1", kind: "group", status: "active" } as const;
const fullGroup = { id: "g2", kind: "group", status: "full" } as const;
const brokenGroup = { id: "g3", kind: "group", status: "link_broken" } as const;
const channel = { id: "c1", kind: "channel", status: "active" } as const;

function values(overrides: Partial<ReportFormValues>): ReportFormValues {
  return { ...emptyReportValues(), ...overrides };
}

function issuePaths(form: ReportFormValues, target: ReportTarget = activeGroup): string[] {
  const result = createReportSchema(target).safeParse(form);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("reasonsFor", () => {
  it("offers the full reason only for an active group", () => {
    expect(reasonsFor(activeGroup)).toEqual(["broken_link", "full", "abusive", "admin_takedown"]);
  });

  it("offers the no longer full reason only for a full group", () => {
    expect(reasonsFor(fullGroup)).toEqual(["broken_link", "not_full", "abusive", "admin_takedown"]);
  });

  it("offers neither full reason for a link broken group", () => {
    expect(reasonsFor(brokenGroup)).toEqual(["broken_link", "abusive", "admin_takedown"]);
  });

  it("never offers a full reason for a channel", () => {
    expect(reasonsFor(channel)).toEqual(["broken_link", "abusive", "admin_takedown"]);
  });
});

describe("createReportSchema", () => {
  it("requires a reason", () => {
    expect(issuePaths(emptyReportValues())).toEqual(["reason"]);
  });

  it("rejects a reason the target does not offer", () => {
    expect(issuePaths(values({ reason: "not_full" }))).toEqual(["reason"]);
    expect(issuePaths(values({ reason: "full" }), channel)).toEqual(["reason"]);
  });

  it("accepts full and not_full with no other field", () => {
    expect(issuePaths(values({ reason: "full" }))).toEqual([]);
    expect(issuePaths(values({ reason: "not_full" }), fullGroup)).toEqual([]);
  });

  it("accepts a broken link without a new link", () => {
    expect(issuePaths(values({ reason: "broken_link", linkChoice: "dont" }))).toEqual([]);
  });

  it("requires the new link when the user has it", () => {
    expect(issuePaths(values({ reason: "broken_link", linkChoice: "have" }))).toEqual(["newLink"]);
  });

  it("accepts a group link and rejects a channel link for a group target", () => {
    const base = { reason: "broken_link", linkChoice: "have" } as const;

    expect(
      issuePaths(values({ ...base, newLink: `https://chat.whatsapp.com/${GROUP_CODE}` })),
    ).toEqual([]);
    expect(issuePaths(values({ ...base, newLink: GROUP_CODE }))).toEqual([]);
    expect(
      issuePaths(values({ ...base, newLink: `https://whatsapp.com/channel/${CHANNEL_CODE}` })),
    ).toEqual(["newLink"]);
  });

  it("accepts a channel link and rejects a group link for a channel target", () => {
    const base = { reason: "broken_link", linkChoice: "have" } as const;

    expect(
      issuePaths(
        values({ ...base, newLink: `https://whatsapp.com/channel/${CHANNEL_CODE}` }),
        channel,
      ),
    ).toEqual([]);
    expect(
      issuePaths(values({ ...base, newLink: `https://chat.whatsapp.com/${GROUP_CODE}` }), channel),
    ).toEqual(["newLink"]);
  });

  it("validates the optional phone and its consent on a broken link", () => {
    const base = { reason: "broken_link", linkChoice: "have", newLink: GROUP_CODE } as const;

    expect(
      issuePaths(
        values({ ...base, contact: { contactWhatsapp: PHONE, isContactConsented: false } }),
      ),
    ).toEqual(["contact.isContactConsented"]);
    expect(
      issuePaths(
        values({ ...base, contact: { contactWhatsapp: PHONE, isContactConsented: true } }),
      ),
    ).toEqual([]);
  });

  it("names the Brazilian number problem on the phone field", () => {
    const base = { reason: "broken_link", linkChoice: "have", newLink: GROUP_CODE } as const;
    const messagesFor = (contactWhatsapp: string): string[] => {
      const result = createReportSchema(activeGroup).safeParse(
        values({ ...base, contact: { contactWhatsapp, isContactConsented: true } }),
      );
      return result.success ? [] : result.error.issues.map((issue) => issue.message);
    };

    expect(messagesFor("+553133334444")).toEqual(["phone.landline"]);
    expect(messagesFor("+553199998888")).toEqual(["phone.missingNinth"]);
  });

  it("allows abuse reports with no details and no phone", () => {
    expect(issuePaths(values({ reason: "abusive" }))).toEqual([]);
  });

  it("bounds abuse details to 10 to 300 characters when filled", () => {
    expect(issuePaths(values({ reason: "abusive", details: "curto" }))).toEqual(["details"]);
    expect(issuePaths(values({ reason: "abusive", details: "a".repeat(301) }))).toEqual([
      "details",
    ]);
    expect(issuePaths(values({ reason: "abusive", details: DETAILS }))).toEqual([]);
  });

  it("requires the admin claim, a phone with consent and a reason for a takedown", () => {
    expect(issuePaths(values({ reason: "admin_takedown" }))).toEqual([
      "isAdmin",
      "contact.contactWhatsapp",
      "details",
    ]);
  });

  it("requires consent for the takedown phone and rejects an invalid phone", () => {
    const base = { reason: "admin_takedown", isAdmin: true, details: DETAILS } as const;

    expect(
      issuePaths(
        values({ ...base, contact: { contactWhatsapp: PHONE, isContactConsented: false } }),
      ),
    ).toEqual(["contact.isContactConsented"]);
    expect(
      issuePaths(
        values({ ...base, contact: { contactWhatsapp: "+55319", isContactConsented: true } }),
      ),
    ).toEqual(["contact.contactWhatsapp"]);
    expect(
      issuePaths(
        values({ ...base, contact: { contactWhatsapp: PHONE, isContactConsented: true } }),
      ),
    ).toEqual([]);
  });

  it("bounds the takedown reason to 10 to 300 characters", () => {
    const base = {
      reason: "admin_takedown",
      isAdmin: true,
      contact: { contactWhatsapp: PHONE, isContactConsented: true },
    } as const;

    expect(issuePaths(values({ ...base, details: "curto" }))).toEqual(["details"]);
    expect(issuePaths(values({ ...base, details: "a".repeat(301) }))).toEqual(["details"]);
  });
});

describe("toReportInput", () => {
  it("returns null while the form is invalid", () => {
    expect(toReportInput(values({ reason: "admin_takedown" }), activeGroup)).toBeNull();
  });

  it("maps full and not_full", () => {
    expect(toReportInput(values({ reason: "full" }), activeGroup)).toEqual({
      reason: "full",
      groupId: "g1",
    });
    expect(toReportInput(values({ reason: "not_full" }), fullGroup)).toEqual({
      reason: "not_full",
      groupId: "g2",
    });
  });

  it("drops a typed link and phone when the user does not have the new link", () => {
    const form = values({
      reason: "broken_link",
      linkChoice: "dont",
      newLink: GROUP_CODE,
      contact: { contactWhatsapp: PHONE, isContactConsented: true },
    });

    expect(toReportInput(form, activeGroup)).toEqual({
      reason: "broken_link",
      groupId: "g1",
      newInviteCode: null,
      contact: null,
    });
  });

  it("stores only the extracted invite code", () => {
    const form = values({
      reason: "broken_link",
      linkChoice: "have",
      newLink: `  https://chat.whatsapp.com/${GROUP_CODE}  `,
    });

    expect(toReportInput(form, activeGroup)).toEqual({
      reason: "broken_link",
      groupId: "g1",
      newInviteCode: GROUP_CODE,
      contact: null,
    });
  });

  it("ignores stale fields that do not belong to the chosen reason", () => {
    const form = values({
      reason: "full",
      details: DETAILS,
      newLink: GROUP_CODE,
      isAdmin: true,
      contact: { contactWhatsapp: PHONE, isContactConsented: true },
    });

    expect(toReportInput(form, activeGroup)).toEqual({ reason: "full", groupId: "g1" });
  });

  it("trims abuse details and maps an empty one to null", () => {
    expect(
      toReportInput(values({ reason: "abusive", details: `  ${DETAILS}  ` }), activeGroup),
    ).toEqual({
      reason: "abusive",
      groupId: "g1",
      details: DETAILS,
      contact: null,
    });
    expect(toReportInput(values({ reason: "abusive", details: "   " }), activeGroup)).toEqual({
      reason: "abusive",
      groupId: "g1",
      details: null,
      contact: null,
    });
  });

  it("maps a takedown with phone and reason", () => {
    const form = values({
      reason: "admin_takedown",
      isAdmin: true,
      details: DETAILS,
      contact: { contactWhatsapp: PHONE, isContactConsented: true },
    });

    expect(toReportInput(form, activeGroup)).toEqual({
      reason: "admin_takedown",
      groupId: "g1",
      details: DETAILS,
      contact: PHONE,
    });
  });
});
