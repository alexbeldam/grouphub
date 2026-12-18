import { describe, expect, it } from "vitest";
import { buildExportPayload, exportFileName } from "@/utils/adminExport";
import { makeGroupRow } from "@/utils/testFactories";

describe("exportFileName", () => {
  it("uses the local calendar date", () => {
    expect(exportFileName(new Date(2026, 11, 5, 23, 59))).toBe("ufmgrupos-export-2026-12-05.json");
  });
});

describe("buildExportPayload", () => {
  it("holds the timestamp, every category and every group untouched", () => {
    const categories = [
      { id: "c1", name: "Geral", slug: "geral", sort_order: 1, created_at: "2026-01-01T00:00:00Z" },
    ];
    const groups = [
      makeGroupRow({ id: "g1", invite_code: "a".repeat(22) }),
      makeGroupRow({ id: "g2", status: "soft_deleted", invite_code: "b".repeat(22) }),
    ];

    const payload = buildExportPayload(new Date("2026-12-18T10:00:00Z"), categories, groups);

    expect(Object.keys(payload)).toEqual(["exported_at", "categories", "groups"]);
    expect(payload.exported_at).toBe("2026-12-18T10:00:00.000Z");
    expect(payload.categories).toEqual(categories);
    expect(payload.groups).toEqual(groups);
  });
});
