import { failureFor } from "@/services/adminGroups";
import { getAdminClient } from "@/services/adminSupabase";
import {
  ADMIN_GROUP_STATUSES,
  type AdminGroupStatus,
  type AdminReport,
  type AdminReportTarget,
} from "@/types/domain";
import { isOneOf, LISTING_KINDS, REPORT_REASONS } from "../../supabase/functions/_shared/domain.ts";

export const ADMIN_REPORTS_QUERY_KEY = ["admin", "reports"] as const;

const REPORT_COLUMNS =
  "id, reason, new_invite_code, is_group_admin, details, contact_whatsapp, is_contact_consented, created_at, groups(id, name, kind, status, invite_code, categories(name))";

interface ReportGroupRow {
  id: string;
  name: string;
  kind: string;
  status: string;
  invite_code: string;
  categories: { name: string } | null;
}

interface ReportRow {
  id: string;
  reason: string;
  new_invite_code: string | null;
  is_group_admin: boolean;
  details: string | null;
  contact_whatsapp: string | null;
  is_contact_consented: boolean;
  created_at: string;
  groups: ReportGroupRow | null;
}

export type ResolveReportRequest =
  | { action: "dismiss" }
  | { action: "apply_new_link" }
  | { action: "update_status"; newStatus: AdminGroupStatus };

function toTarget(row: ReportGroupRow | null): AdminReportTarget | null {
  if (
    row === null ||
    !isOneOf(LISTING_KINDS, row.kind) ||
    !isOneOf(ADMIN_GROUP_STATUSES, row.status)
  ) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    status: row.status,
    inviteCode: row.invite_code,
    categoryName: row.categories?.name ?? "",
  };
}

function toReport(row: ReportRow): AdminReport | null {
  const group = toTarget(row.groups);
  if (group === null || !isOneOf(REPORT_REASONS, row.reason)) {
    return null;
  }

  return {
    id: row.id,
    reason: row.reason,
    newInviteCode: row.new_invite_code,
    isGroupAdmin: row.is_group_admin,
    details: row.details,
    contactWhatsapp: row.contact_whatsapp,
    isContactConsented: row.is_contact_consented,
    createdAt: row.created_at,
    group,
  };
}

export async function fetchPendingReports(): Promise<AdminReport[]> {
  const { data, error } = await getAdminClient()
    .from("reports")
    .select(REPORT_COLUMNS)
    .order("created_at", { ascending: true });

  if (error) {
    throw failureFor(error);
  }

  return data.flatMap((row) => toReport(row) ?? []);
}

export async function resolveReport(
  reportId: string,
  request: ResolveReportRequest,
): Promise<void> {
  const { error } = await getAdminClient().rpc("resolve_report", {
    report_id: reportId,
    action: request.action,
    ...(request.action === "update_status" ? { new_status: request.newStatus } : {}),
  });

  if (error) {
    throw failureFor(error);
  }
}
