import { postToFunction, type Payload, type SubmitResult } from "@/services/edgeFunction";

interface ReportBase {
  groupId: string;
}

export interface FlagReportInput extends ReportBase {
  reason: "full" | "not_full";
}

export interface BrokenLinkReportInput extends ReportBase {
  reason: "broken_link";
  newInviteCode: string | null;
  contact: string | null;
}

export interface AbusiveReportInput extends ReportBase {
  reason: "abusive";
  details: string | null;
  contact: string | null;
}

export interface TakedownReportInput extends ReportBase {
  reason: "admin_takedown";
  details: string;
  contact: string;
}

export type ReportInput =
  FlagReportInput | BrokenLinkReportInput | AbusiveReportInput | TakedownReportInput;

function contactFields(contact: string | null): Payload {
  return contact === null ? {} : { contact_whatsapp: contact, is_contact_consented: true };
}

function detailsField(details: string | null): Payload {
  return details === null ? {} : { details };
}

function reasonFields(input: ReportInput): Payload {
  switch (input.reason) {
    case "full":
    case "not_full":
      return {};
    case "broken_link":
      return input.newInviteCode === null
        ? {}
        : { new_invite_code: input.newInviteCode, ...contactFields(input.contact) };
    case "abusive":
      return { ...detailsField(input.details), ...contactFields(input.contact) };
    case "admin_takedown":
      return {
        is_group_admin: true,
        details: input.details,
        ...contactFields(input.contact),
      };
  }
}

export function submitReport(input: ReportInput, turnstileToken: string): Promise<SubmitResult> {
  const payload: Payload = {
    group_id: input.groupId,
    reason: input.reason,
    ...reasonFields(input),
  };
  return postToFunction("submit-report", payload, turnstileToken);
}
