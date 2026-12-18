import type { Database } from "@/types/database";
import type { ReportReason, SuggestionType } from "../../supabase/functions/_shared/domain.ts";

export const GROUP_STATUSES = ["active", "full", "link_broken"] as const;
export const ADMIN_GROUP_STATUSES = [...GROUP_STATUSES, "soft_deleted"] as const;
export const GROUP_KINDS = ["group", "channel"] as const;

export type GroupStatus = (typeof GROUP_STATUSES)[number];
export type GroupKind = (typeof GROUP_KINDS)[number];
export type AdminGroupStatus = (typeof ADMIN_GROUP_STATUSES)[number];

type GroupRow = Database["public"]["Tables"]["groups"]["Row"];
type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

export type Category = Pick<CategoryRow, "id" | "name" | "sort_order">;

export type CategoryChoice =
  { kind: "existing"; categoryId: string } | { kind: "new"; name: string };

export interface Group extends Omit<GroupRow, "invite_code" | "status" | "kind"> {
  status: GroupStatus;
  kind: GroupKind;
  categories: Category;
}

export interface AdminGroup extends Omit<GroupRow, "status" | "kind"> {
  status: AdminGroupStatus;
  kind: GroupKind;
  categories: Category;
}

export type AdminCategoryRow = CategoryRow;

export interface AdminCategory {
  id: string;
  name: string;
  groupCount: number;
  pendingSubmissionCount: number;
}
export type AdminGroupRow = GroupRow;

export interface AdminSubmission {
  id: string;
  kind: GroupKind;
  suggestionType: SuggestionType;
  groupName: string;
  description: string | null;
  inviteCode: string | null;
  categoryName: string | null;
  suggestedCategoryName: string | null;
  contactWhatsapp: string | null;
  isContactConsented: boolean;
  createdAt: string;
}

export interface AdminReportTarget {
  id: string;
  name: string;
  kind: GroupKind;
  status: AdminGroupStatus;
  inviteCode: string;
  categoryName: string;
}

export interface AdminReport {
  id: string;
  reason: ReportReason;
  newInviteCode: string | null;
  isGroupAdmin: boolean;
  details: string | null;
  contactWhatsapp: string | null;
  isContactConsented: boolean;
  createdAt: string;
  group: AdminReportTarget;
}

export interface AdminReportGroup {
  group: AdminReportTarget;
  reports: AdminReport[];
}
