import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

type AuthOptions = NonNullable<Parameters<typeof createClient>[2]>["auth"];

export interface SupabaseEnv {
  url: string | undefined;
  anonKey: string | undefined;
}

export function createSupabaseClient(
  { url, anonKey }: SupabaseEnv,
  auth: AuthOptions = { persistSession: false },
): SupabaseClient<Database> {
  if (!url) {
    throw new Error("Missing VITE_SUPABASE_URL. Copy .env.example to .env.local and fill it in.");
  }

  if (!anonKey) {
    throw new Error(
      "Missing VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill it in.",
    );
  }

  return createClient<Database>(url, anonKey, {
    auth,
  });
}

export const supabase = createSupabaseClient({
  url: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
});
