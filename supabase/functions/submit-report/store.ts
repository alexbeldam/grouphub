import type { SupabaseClient } from "@supabase/supabase-js";
import type { GroupStatus, ListingKind } from "../_shared/domain.ts";
import { isInviteCodeListed } from "../_shared/invite-code-queries.ts";
import { classifyInsertFailure, StoreError } from "../_shared/postgres-errors.ts";
import type { ReportInsertOutcome, ReportStore } from "./handler.ts";

interface TargetRow {
  kind: ListingKind;
  status: GroupStatus;
}

const OUTCOME_BY_FAILURE: Record<string, ReportInsertOutcome> = {
  foreign_key_violation: "unknown_group",
  rate_limited: "rate_limited",
};

export function createReportStore(client: SupabaseClient): ReportStore {
  return {
    isInviteCodeListed: (code) => isInviteCodeListed(client, code),

    async findReportTarget(groupId) {
      const { data, error } = await client
        .from("groups")
        .select("kind, status")
        .eq("id", groupId)
        .maybeSingle<TargetRow>();
      if (error) {
        throw new StoreError("find report target", error.code);
      }
      return data;
    },

    async insertReport(report) {
      const { error } = await client.from("reports").insert({
        group_id: report.groupId,
        reason: report.reason,
        new_invite_code: report.newInviteCode,
        is_group_admin: report.isGroupAdmin,
        details: report.details,
        contact_whatsapp: report.contactWhatsapp,
        is_contact_consented: report.isContactConsented,
        ip_hash: report.ipHash,
      });
      if (!error) {
        return "inserted";
      }

      const outcome = OUTCOME_BY_FAILURE[classifyInsertFailure(error)];
      if (outcome === undefined) {
        throw new StoreError("insert report", error.code);
      }
      return outcome;
    },
  };
}
