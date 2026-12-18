import { describe, expect, it } from "vitest";
import { flipOrder, sortSubmissions } from "@/utils/adminSubmissionOrder";
import { makeSubmission } from "@/utils/testFactories";

const OLD = makeSubmission({ id: "old", createdAt: "2026-12-01T10:00:00Z" });
const MIDDLE = makeSubmission({ id: "middle", createdAt: "2026-12-05T10:00:00Z" });
const NEW = makeSubmission({ id: "new", createdAt: "2026-12-09T10:00:00Z" });

describe("sortSubmissions", () => {
  it("puts the oldest first", () => {
    expect(sortSubmissions([NEW, OLD, MIDDLE], "oldest").map(({ id }) => id)).toEqual([
      "old",
      "middle",
      "new",
    ]);
  });

  it("puts the newest first", () => {
    expect(sortSubmissions([OLD, NEW, MIDDLE], "newest").map(({ id }) => id)).toEqual([
      "new",
      "middle",
      "old",
    ]);
  });

  it("does not mutate its input", () => {
    const input = [NEW, OLD];
    sortSubmissions(input, "oldest");

    expect(input).toEqual([NEW, OLD]);
  });
});

describe("flipOrder", () => {
  it("toggles between the two orders", () => {
    expect(flipOrder("oldest")).toBe("newest");
    expect(flipOrder("newest")).toBe("oldest");
  });
});
