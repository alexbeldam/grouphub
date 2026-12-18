import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { format, resolveConfig } from "prettier";

const TYPES_PATH = "src/types/database.ts";
const mode = process.argv[2];

if (mode !== "write" && mode !== "check") {
  console.error("Usage: node scripts/dbTypes.mjs <write|check>");
  process.exit(2);
}

const generation = spawnSync("pnpm", ["exec", "supabase", "gen", "types", "typescript"], {
  encoding: "utf8",
  shell: true,
  maxBuffer: 16 * 1024 * 1024,
});

if (generation.status !== 0) {
  console.error(generation.stderr);
  console.error("Type generation failed. Is the local Supabase stack running?");
  process.exit(1);
}

const options = await resolveConfig(TYPES_PATH);
const generated = await format(generation.stdout, { ...options, filepath: TYPES_PATH });

if (mode === "write") {
  writeFileSync(TYPES_PATH, generated);
  console.log(`${TYPES_PATH} regenerated.`);
  process.exit(0);
}

const committed = readFileSync(TYPES_PATH, "utf8");

if (committed !== generated) {
  console.error(`${TYPES_PATH} is out of sync with the migrations. Run: pnpm types:gen`);
  process.exit(1);
}

console.log(`${TYPES_PATH} is in sync with the migrations.`);
