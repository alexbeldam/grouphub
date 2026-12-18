import type { SupabaseClient } from "@supabase/supabase-js";
import type { GroupStatus, ListingKind } from "../_shared/domain.ts";
import { StoreError } from "../_shared/postgres-errors.ts";
import type { InviteStore } from "./handler.ts";

interface InviteRow {
  kind: ListingKind;
  status: GroupStatus;
  invite_code: string;
}

export function createInviteStore(client: SupabaseClient): InviteStore {
  return {
    async findInviteTarget(groupId) {
      const { data, error } = await client
        .from("groups")
        .select("kind, status, invite_code")
        .eq("id", groupId)
        .maybeSingle<InviteRow>();
      if (error) {
        throw new StoreError("find invite target", error.code);
      }
      return data === null
        ? null
        : { kind: data.kind, status: data.status, inviteCode: data.invite_code };
    },
  };
}
