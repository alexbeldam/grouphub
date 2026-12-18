import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const FORBIDDEN_API = ["dangerously", "SetInnerHTML"].join("");
const THIS_FILE = "noInnerHtml.test.ts";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    return /\.(ts|tsx)$/.test(entry) && entry !== THIS_FILE ? [path] : [];
  });
}

describe("XSS guard (TR-4.2)", () => {
  it("never uses the raw HTML injection API in the source tree", () => {
    const offenders = sourceFiles("src").filter((file) =>
      readFileSync(file, "utf8").includes(FORBIDDEN_API),
    );

    expect(offenders).toEqual([]);
  });
});
