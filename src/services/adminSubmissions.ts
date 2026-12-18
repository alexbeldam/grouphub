import { getAdminClient } from "@/services/adminSupabase";
import { failureFor } from "@/services/adminGroups";
import type { AdminSubmission } from "@/types/domain";
import {
  isOneOf,
  LISTING_KINDS,
  SUGGESTION_TYPES,
} from "../../supabase/functions/_shared/domain.ts";

export const ADMIN_SUBMISSIONS_QUERY_KEY = ["admin", "submissions"] as const;

const SUBMISSION_COLUMNS =
  "id, kind, suggestion_type, group_name, description, invite_code, category_id, suggested_category_name, contact_whatsapp, is_contact_consented, created_at, categories(name)";

interface SubmissionRow {
  id: string;
  kind: string;
  suggestion_type: string;
  group_name: string;
  description: string | null;
  invite_code: string | null;
  suggested_category_name: string | null;
  contact_whatsapp: string | null;
  is_contact_consented: boolean;
  created_at: string;
  categories: { name: string } | null;
}

function toSubmission(row: SubmissionRow): AdminSubmission | null {
  if (!isOneOf(LISTING_KINDS, row.kind) || !isOneOf(SUGGESTION_TYPES, row.suggestion_type)) {
    return null;
  }

  return {
    id: row.id,
    kind: row.kind,
    suggestionType: row.suggestion_type,
    groupName: row.group_name,
    description: row.description,
    inviteCode: row.invite_code,
    categoryName: row.categories?.name ?? null,
    suggestedCategoryName: row.suggested_category_name,
    contactWhatsapp: row.contact_whatsapp,
    isContactConsented: row.is_contact_consented,
    createdAt: row.created_at,
  };
}

export async function fetchPendingSubmissions(): Promise<AdminSubmission[]> {
  const { data, error } = await getAdminClient()
    .from("submissions")
    .select(SUBMISSION_COLUMNS)
    .order("created_at", { ascending: true });

  if (error) {
    throw failureFor(error);
  }

  return data.flatMap((row) => toSubmission(row) ?? []);
}

export async function approveSubmission(submissionId: string, isOfficial: boolean): Promise<void> {
  const { error } = await getAdminClient().rpc("approve_submission", {
    submission_id: submissionId,
    is_official: isOfficial,
  });

  if (error) {
    throw failureFor(error);
  }
}

export async function dismissSubmission(submissionId: string): Promise<void> {
  const { error } = await getAdminClient().rpc("dismiss_submission", {
    submission_id: submissionId,
  });

  if (error) {
    throw failureFor(error);
  }
}
