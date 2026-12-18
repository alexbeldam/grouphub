import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseClient } from "@/services/supabase";
import type { Database } from "@/types/database";

export const ADMIN_STORAGE_KEY = "ufmgrupos-admin-auth";

let adminClient: SupabaseClient<Database> | null = null;

export function getAdminClient(): SupabaseClient<Database> {
  adminClient ??= createSupabaseClient(
    {
      url: import.meta.env.VITE_SUPABASE_URL,
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    { persistSession: true, storageKey: ADMIN_STORAGE_KEY },
  );

  return adminClient;
}
