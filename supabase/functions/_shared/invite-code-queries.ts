import type { SupabaseClient } from "@supabase/supabase-js";
import { StoreError } from "./postgres-errors.ts";

async function hasRowWithInviteCode(
  client: SupabaseClient,
  table: "groups" | "submissions",
  code: string,
): Promise<boolean> {
  const { data, error } = await client.from(table).select("id").eq("invite_code", code).limit(1);
  if (error) {
    throw new StoreError(`check ${table} invite code`, error.code);
  }
  return data.length > 0;
}

export function isInviteCodeListed(client: SupabaseClient, code: string): Promise<boolean> {
  return hasRowWithInviteCode(client, "groups", code);
}

export function isInviteCodePending(client: SupabaseClient, code: string): Promise<boolean> {
  return hasRowWithInviteCode(client, "submissions", code);
}
