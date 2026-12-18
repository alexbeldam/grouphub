import { describe, expect, it } from "vitest";
import { isNew } from "@/utils/isNew";
import type { GroupStatus } from "@/types/domain";

const NOW = new Date("2026-12-17T12:00:00.000Z");
const SEVEN_DAYS_MS = 604_800_000;

const listedAgo = (ms: number) => ({
  status: "active" as GroupStatus,
  listed_at: new Date(NOW.getTime() - ms).toISOString(),
});

describe("isNew", () => {
  it("is new when listed just now", () => {
    expect(isNew(listedAgo(0), NOW)).toBe(true);
  });

  it("is new at exactly 7 days", () => {
    expect(isNew(listedAgo(SEVEN_DAYS_MS), NOW)).toBe(true);
  });

  it("is not new one millisecond past 7 days", () => {
    expect(isNew(listedAgo(SEVEN_DAYS_MS + 1), NOW)).toBe(false);
  });

  it.each<GroupStatus>(["full", "link_broken"])("is never new when status is %s", (status) => {
    expect(isNew({ ...listedAgo(0), status }, NOW)).toBe(false);
  });
});
