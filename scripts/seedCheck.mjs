import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const container = "supabase_db_ufmgrupos";
const seed = readFileSync("supabase/seed.sql", "utf8");
const snapshot = "select name, slug, sort_order from public.categories order by sort_order, name;";

function psql(sql) {
  return execFileSync(
    "docker",
    ["exec", "-i", container, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At"],
    { input: sql, encoding: "utf8" },
  );
}

const before = psql(snapshot);
if (!before.trim()) {
  console.error("The seed left the categories table empty.");
  process.exit(1);
}

psql(seed);
const after = psql(snapshot);
if (before !== after) {
  console.error("Running the seed a second time changed the categories.");
  process.exit(1);
}

console.log(`Seed is idempotent: ${before.trim().split("\n").length} categories unchanged.`);
