import { describe, expect, it } from "vitest";
import { createSupabaseClient } from "@/services/supabase";

describe("createSupabaseClient", () => {
  it("fails clearly when the URL is missing", () => {
    expect(() => createSupabaseClient({ url: undefined, anonKey: "key" })).toThrow(
      "VITE_SUPABASE_URL",
    );
  });

  it("fails clearly when the anon key is missing", () => {
    expect(() => createSupabaseClient({ url: "http://127.0.0.1:54321", anonKey: "" })).toThrow(
      "VITE_SUPABASE_ANON_KEY",
    );
  });

  it("creates a client when both values are present", () => {
    expect(() =>
      createSupabaseClient({ url: "http://127.0.0.1:54321", anonKey: "key" }),
    ).not.toThrow();
  });
});
