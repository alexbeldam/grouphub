import { describe, expect, it } from "vitest";

const ALLOWED_IMPORTERS = [
  "/src/types/domain.ts",
  "/src/services/supabase.ts",
  "/src/services/adminSupabase.ts",
];
const DATABASE_IMPORT = /from\s+['"]@\/types\/database['"]/;

const sources = import.meta.glob<string>("/src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("generated database types", () => {
  it("are imported only by the domain types and the Supabase client", () => {
    const importers = Object.entries(sources)
      .filter(([, content]) => DATABASE_IMPORT.test(content))
      .map(([path]) => path)
      .filter((path) => !path.endsWith(".test.ts"))
      .sort();

    expect(importers).toEqual([...ALLOWED_IMPORTERS].sort());
  });
});
