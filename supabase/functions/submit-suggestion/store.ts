import type { SupabaseClient } from "@supabase/supabase-js";
import { isInviteCodeListed, isInviteCodePending } from "../_shared/invite-code-queries.ts";
import { classifyInsertFailure, StoreError } from "../_shared/postgres-errors.ts";
import type { InsertOutcome, SuggestionStore } from "./handler.ts";

const OUTCOME_BY_FAILURE: Record<string, InsertOutcome> = {
  unique_violation: "duplicate_invite_code",
  foreign_key_violation: "unknown_category",
  rate_limited: "rate_limited",
};

export function createSuggestionStore(client: SupabaseClient): SuggestionStore {
  return {
    isInviteCodeListed: (code) => isInviteCodeListed(client, code),
    isInviteCodePending: (code) => isInviteCodePending(client, code),

    async insertSubmission(submission) {
      const { error } = await client.from("submissions").insert({
        kind: submission.kind,
        category_id: submission.categoryId,
        suggested_category_name: submission.suggestedCategoryName,
        suggestion_type: submission.suggestionType,
        group_name: submission.groupName,
        description: submission.description,
        invite_code: submission.inviteCode,
        is_content_attested: submission.isContentAttested,
        contact_whatsapp: submission.contactWhatsapp,
        is_contact_consented: submission.isContactConsented,
        ip_hash: submission.ipHash,
      });
      if (!error) {
        return "inserted";
      }

      const outcome = OUTCOME_BY_FAILURE[classifyInsertFailure(error)];
      if (outcome === undefined) {
        throw new StoreError("insert submission", error.code);
      }
      return outcome;
    },
  };
}
