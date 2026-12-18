import { describe, expect, it } from "vitest";
import { classifyChanges, EVERYTHING } from "./changeAreas.mjs";

describe("classifyChanges", () => {
  it("reports nothing for an empty diff", () => {
    expect(classifyChanges([])).toEqual({
      backend: false,
      frontend: false,
      tooling: false,
      validate: false,
    });
  });

  it.each([
    ["README.md"],
    ["docs/TR.md"],
    ["CONTRIBUTING.md"],
    [".github/pull_request_template.md"],
    ["supabase/dev/mock-data.sql"],
    ["LICENSE"],
  ])("skips %s", (path) => {
    expect(classifyChanges([path]).validate).toBe(false);
  });

  it.each([
    ["supabase/migrations/20261218160000_brazil_mobile_contacts.sql"],
    ["supabase/functions/get-invite/handler.ts"],
    ["supabase/functions/_shared/validation.ts"],
    ["supabase/seed.sql"],
    ["supabase/config.jsonc"],
    ["workers/keepalive/src/index.ts"],
  ])("treats %s as backend", (path) => {
    expect(classifyChanges([path])).toEqual({
      backend: true,
      frontend: false,
      tooling: false,
      validate: true,
    });
  });

  it.each([
    ["src/App.tsx"],
    ["public/favicon.svg"],
    ["index.html"],
    ["vite.config.ts"],
    ["tsconfig.app.json"],
    ["tsconfig.json"],
    ["components.json"],
    ["package.json"],
    ["pnpm-lock.yaml"],
    ["pnpm-workspace.yaml"],
  ])("treats %s as frontend", (path) => {
    expect(classifyChanges([path])).toEqual({
      backend: false,
      frontend: true,
      tooling: false,
      validate: true,
    });
  });

  it.each([
    ["scripts/dbTypes.mjs"],
    ["scripts/changeAreas.mjs"],
    ["supabase/tests/database/constraints.test.sql"],
    [".prettierrc.json"],
    [".prettierignore"],
    [".github/workflows/pull-request.yml"],
    [".github/actions/validate/action.yml"],
  ])("treats %s as tooling", (path) => {
    expect(classifyChanges([path])).toEqual({
      backend: false,
      frontend: false,
      tooling: true,
      validate: true,
    });
  });

  it("combines areas across a mixed diff and ignores the docs in it", () => {
    expect(
      classifyChanges(["README.md", "src/App.tsx", "supabase/migrations/1_a.sql", "docs/TR.md"]),
    ).toEqual({ backend: true, frontend: true, tooling: false, validate: true });
  });

  it("does not match a path that only shares a prefix", () => {
    expect(classifyChanges(["srcs/notes.txt", "scripts-old/readme.txt"]).validate).toBe(false);
  });

  it("exposes a result with every area set for dispatch and unknown ranges", () => {
    expect(EVERYTHING).toEqual({ backend: true, frontend: true, tooling: true, validate: true });
  });
});
