import { z } from "zod";
import type { ReportInput } from "@/services/report";
import type { Group } from "@/types/domain";
import {
  contactPair,
  detailsField,
  PHONE_MESSAGE_BY_ISSUE,
  type ContactPair,
} from "@/utils/formRules";
import { isCompletePhone } from "@/utils/phone";
import {
  REPORT_REASONS,
  type ListingKind,
  type ReportReason,
} from "../../supabase/functions/_shared/domain.ts";
import { extractInviteCode } from "../../supabase/functions/_shared/invite-code.ts";
import { DETAILS_BOUNDS } from "../../supabase/functions/_shared/validation.ts";

export const LINK_CHOICES = ["have", "dont"] as const;

export type LinkChoice = (typeof LINK_CHOICES)[number];

export type ReportTarget = Pick<Group, "id" | "kind" | "status">;

export interface ReportFormValues {
  reason: ReportReason | null;
  linkChoice: LinkChoice;
  newLink: string;
  details: string;
  contact: ContactPair;
  isAdmin: boolean;
}

const MESSAGE = {
  reason: "report.reasonRequired",
  inviteRequired: "fields.inviteRequired",
  wrongLinkType: "errors.wrongLinkType",
  phone: "phone.invalid",
  consent: "phone.consentRequired",
  admin: "report.adminRequired",
  details: "report.detailsInvalid",
  takedownReason: "report.takedownReasonInvalid",
} as const;

export function emptyReportValues(
  reason: ReportReason | null = null,
  linkChoice: LinkChoice = "have",
): ReportFormValues {
  return {
    reason,
    linkChoice,
    newLink: "",
    details: "",
    contact: { contactWhatsapp: "", isContactConsented: false },
    isAdmin: false,
  };
}

export function reasonsFor({
  kind,
  status,
}: Pick<ReportTarget, "kind" | "status">): ReportReason[] {
  return REPORT_REASONS.filter((reason) => {
    if (reason === "full") {
      return status === "active" && kind === "group";
    }
    if (reason === "not_full") {
      return status === "full";
    }
    return true;
  });
}

type Context = z.RefinementCtx;

function flag(context: Context, path: (string | number)[], message: string): void {
  context.addIssue({ code: "custom", path, message });
}

function checkContact(contact: ContactPair, context: Context, required: boolean): void {
  if (required && contact.contactWhatsapp === "") {
    flag(context, ["contact", "contactWhatsapp"], MESSAGE.phone);
    return;
  }
  const result = contactPair.safeParse(contact);
  if (result.success) {
    return;
  }
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    flag(
      context,
      ["contact", String(field)],
      field === "contactWhatsapp"
        ? (PHONE_MESSAGE_BY_ISSUE[issue.message] ?? MESSAGE.phone)
        : MESSAGE.consent,
    );
  }
}

function checkNewLink(newLink: string, kind: ListingKind, context: Context): void {
  if (newLink.trim() === "") {
    flag(context, ["newLink"], MESSAGE.inviteRequired);
    return;
  }
  const result = extractInviteCode(newLink, kind);
  if (!result.ok) {
    flag(
      context,
      ["newLink"],
      result.error === "WRONG_LINK_TYPE" ? MESSAGE.wrongLinkType : `fields.inviteInvalid_${kind}`,
    );
  }
}

function lengthOf(value: string): number {
  return [...value].length;
}

function isWithinDetailsBounds(details: string): boolean {
  const length = lengthOf(details.trim());
  return length >= DETAILS_BOUNDS.min && length <= DETAILS_BOUNDS.max;
}

function checkOptionalDetails(details: string, context: Context): void {
  if (!detailsField.safeParse(details).success) {
    flag(context, ["details"], MESSAGE.details);
  }
}

function checkRequiredDetails(details: string, context: Context): void {
  if (!isWithinDetailsBounds(details)) {
    flag(context, ["details"], MESSAGE.takedownReason);
  }
}

function checkReasonFields(
  values: ReportFormValues,
  reason: ReportReason,
  kind: ListingKind,
  context: Context,
): void {
  switch (reason) {
    case "full":
    case "not_full":
      return;
    case "broken_link":
      if (values.linkChoice === "have") {
        checkNewLink(values.newLink, kind, context);
        checkContact(values.contact, context, false);
      }
      return;
    case "abusive":
      checkOptionalDetails(values.details, context);
      checkContact(values.contact, context, false);
      return;
    case "admin_takedown":
      if (!values.isAdmin) {
        flag(context, ["isAdmin"], MESSAGE.admin);
      }
      checkContact(values.contact, context, true);
      checkRequiredDetails(values.details, context);
  }
}

const reportFormShape = z.object({
  reason: z.enum(REPORT_REASONS).nullable(),
  linkChoice: z.enum(LINK_CHOICES),
  newLink: z.string(),
  details: z.string(),
  contact: z.object({ contactWhatsapp: z.string(), isContactConsented: z.boolean() }),
  isAdmin: z.boolean(),
});

export function createReportSchema(target: Pick<ReportTarget, "kind" | "status">) {
  const allowed = reasonsFor(target);

  return reportFormShape.superRefine((values, context) => {
    if (values.reason === null || !allowed.includes(values.reason)) {
      flag(context, ["reason"], MESSAGE.reason);
      return;
    }
    checkReasonFields(values, values.reason, target.kind, context);
  });
}

function contactOrNull(contact: ContactPair): string | null {
  return contact.contactWhatsapp !== "" && isCompletePhone(contact.contactWhatsapp)
    ? contact.contactWhatsapp
    : null;
}

function detailsOrNull(details: string): string | null {
  const trimmed = details.trim();
  return trimmed === "" ? null : trimmed;
}

function buildInput(
  values: ReportFormValues,
  reason: ReportReason,
  target: ReportTarget,
): ReportInput | null {
  const groupId = target.id;
  switch (reason) {
    case "full":
    case "not_full":
      return { reason, groupId };
    case "broken_link": {
      if (values.linkChoice === "dont") {
        return { reason, groupId, newInviteCode: null, contact: null };
      }
      const invite = extractInviteCode(values.newLink, target.kind);
      if (!invite.ok) {
        return null;
      }
      return {
        reason,
        groupId,
        newInviteCode: invite.code,
        contact: contactOrNull(values.contact),
      };
    }
    case "abusive":
      return {
        reason,
        groupId,
        details: detailsOrNull(values.details),
        contact: contactOrNull(values.contact),
      };
    case "admin_takedown": {
      const details = detailsOrNull(values.details);
      const contact = contactOrNull(values.contact);
      return details === null || contact === null ? null : { reason, groupId, details, contact };
    }
  }
}

export function toReportInput(values: ReportFormValues, target: ReportTarget): ReportInput | null {
  if (values.reason === null || !createReportSchema(target).safeParse(values).success) {
    return null;
  }
  return buildInput(values, values.reason, target);
}
