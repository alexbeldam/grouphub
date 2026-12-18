import {
  isOneOf,
  REPORT_REASONS,
  type GroupStatus,
  type ListingKind,
  type ReportReason,
} from "../_shared/domain.ts";
import type { EndpointResult, RequestContext } from "../_shared/endpoint.ts";
import { ApiError } from "../_shared/error-codes.ts";
import { extractInviteCode } from "../_shared/invite-code.ts";
import {
  assertAdminClaim,
  DETAILS_BOUNDS,
  isUuid,
  optionalText,
  readContactChoice,
} from "../_shared/validation.ts";

export interface NewReport {
  groupId: string;
  reason: ReportReason;
  newInviteCode: string | null;
  isGroupAdmin: boolean;
  details: string | null;
  contactWhatsapp: string | null;
  isContactConsented: boolean;
  ipHash: string;
}

export interface ReportTarget {
  kind: ListingKind;
  status: GroupStatus;
}

export type ReportInsertOutcome = "inserted" | "rate_limited" | "unknown_group";

export interface ReportStore {
  findReportTarget(groupId: string): Promise<ReportTarget | null>;
  isInviteCodeListed(code: string): Promise<boolean>;
  insertReport(report: NewReport): Promise<ReportInsertOutcome>;
}

type Body = Record<string, unknown>;
type ReportFields = Omit<NewReport, "groupId" | "reason" | "ipHash">;

const NO_EXTRA_FIELDS: ReportFields = {
  newInviteCode: null,
  isGroupAdmin: false,
  details: null,
  contactWhatsapp: null,
  isContactConsented: false,
};

function invalid(field: string): ApiError {
  return new ApiError("INVALID_PAYLOAD", field);
}

function assertReasonMatchesStatus(reason: ReportReason, target: ReportTarget): void {
  const statusByReason: Partial<Record<ReportReason, GroupStatus>> = {
    full: "active",
    not_full: "full",
  };
  const requiredStatus = statusByReason[reason];
  const isStatusMismatch = requiredStatus !== undefined && target.status !== requiredStatus;
  const isFullOnChannel = reason === "full" && target.kind === "channel";
  if (isStatusMismatch || isFullOnChannel) {
    throw new ApiError("GROUP_STATUS_CHANGED");
  }
}

function readOptionalDetails(body: Body): string | null {
  const details = optionalText(body["details"], DETAILS_BOUNDS);
  if (!details.valid) {
    throw invalid("details");
  }
  return details.value;
}

function readRequiredDetails(body: Body): string {
  const details = readOptionalDetails(body);
  if (details === null) {
    throw invalid("details");
  }
  return details;
}

async function readNewInviteCode(
  body: Body,
  kind: ListingKind,
  store: ReportStore,
): Promise<string | null> {
  const raw = body["new_invite_code"];
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) {
    return null;
  }
  if (typeof raw !== "string") {
    throw invalid("new_invite_code");
  }

  const extracted = extractInviteCode(raw, kind);
  if (!extracted.ok) {
    throw new ApiError(extracted.error, "new_invite_code");
  }
  if (await store.isInviteCodeListed(extracted.code)) {
    throw new ApiError("ALREADY_LISTED");
  }
  return extracted.code;
}

async function readBrokenLinkFields(
  body: Body,
  kind: ListingKind,
  store: ReportStore,
): Promise<ReportFields> {
  const newInviteCode = await readNewInviteCode(body, kind, store);
  if (newInviteCode === null) {
    return NO_EXTRA_FIELDS;
  }
  return {
    ...NO_EXTRA_FIELDS,
    newInviteCode,
    ...readContactChoice(body, { required: false }),
  };
}

function readTakedownFields(body: Body): ReportFields {
  assertAdminClaim(body, "is_group_admin");
  return {
    ...NO_EXTRA_FIELDS,
    isGroupAdmin: true,
    ...readContactChoice(body, { required: true }),
    details: readRequiredDetails(body),
  };
}

function readAbusiveFields(body: Body): ReportFields {
  return {
    ...NO_EXTRA_FIELDS,
    details: readOptionalDetails(body),
    ...readContactChoice(body, { required: false }),
  };
}

async function readReasonFields(
  reason: ReportReason,
  body: Body,
  target: ReportTarget,
  store: ReportStore,
): Promise<ReportFields> {
  switch (reason) {
    case "broken_link":
      return readBrokenLinkFields(body, target.kind, store);
    case "abusive":
      return readAbusiveFields(body);
    case "admin_takedown":
      return readTakedownFields(body);
    case "full":
    case "not_full":
      return NO_EXTRA_FIELDS;
  }
}

function assertInserted(outcome: ReportInsertOutcome): void {
  switch (outcome) {
    case "inserted":
      return;
    case "rate_limited":
      throw new ApiError("RATE_LIMITED");
    case "unknown_group":
      throw new ApiError("GROUP_NOT_AVAILABLE");
  }
}

export function createSubmitReportHandler(
  store: ReportStore,
): (context: RequestContext) => Promise<EndpointResult> {
  return async ({ body, ipHash }) => {
    const groupId = body["group_id"];
    if (!isUuid(groupId)) {
      throw invalid("group_id");
    }
    const reason = body["reason"];
    if (!isOneOf(REPORT_REASONS, reason)) {
      throw invalid("reason");
    }

    const target = await store.findReportTarget(groupId);
    if (target === null || target.status === "soft_deleted") {
      throw new ApiError("GROUP_NOT_AVAILABLE");
    }
    assertReasonMatchesStatus(reason, target);

    const fields = await readReasonFields(reason, body, target, store);
    assertInserted(await store.insertReport({ groupId, reason, ipHash, ...fields }));
    return { status: 201, body: { ok: true } };
  };
}
