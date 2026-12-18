import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const AREAS = {
  backend: [
    "supabase/migrations/",
    "supabase/functions/",
    "supabase/seed.sql",
    "supabase/config.jsonc",
    "workers/keepalive/",
  ],
  frontend: [
    "src/",
    "public/",
    "index.html",
    "vite.config.ts",
    "tsconfig",
    "components.json",
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
  ],
  tooling: [
    "scripts/",
    "supabase/tests/",
    ".prettierrc.json",
    ".prettierignore",
    ".github/workflows/",
    ".github/actions/",
  ],
};

export const EVERYTHING = { backend: true, frontend: true, tooling: true, validate: true };

function touches(paths, prefixes) {
  return paths.some((path) => prefixes.some((prefix) => path.startsWith(prefix)));
}

export function classifyChanges(paths) {
  const backend = touches(paths, AREAS.backend);
  const frontend = touches(paths, AREAS.frontend);
  const tooling = touches(paths, AREAS.tooling);
  return { backend, frontend, tooling, validate: backend || frontend || tooling };
}

function summaryTable(result, reason) {
  const rows = Object.entries(result).map(([area, changed]) => `| ${area} | ${changed} |`);
  return [`### Changed areas (${reason})`, "", "| Area | Changed |", "| --- | --- |", ...rows, ""];
}

function main() {
  const everything = process.argv.includes("--all");
  const paths = readFileSync(0, "utf8").split("\n").filter(Boolean);
  const result = everything ? EVERYTHING : classifyChanges(paths);
  const reason = everything ? "forced" : `${paths.length} files in the diff`;

  const lines = Object.entries(result).map(([area, changed]) => `${area}=${changed}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, lines.join("\n") + "\n");
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryTable(result, reason).join("\n"));
  }
  console.log(lines.join("\n"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
