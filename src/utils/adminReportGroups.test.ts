import { describe, expect, it } from "vitest";
import { actionsFor, groupReports } from "@/utils/adminReportGroups";
import { makeReport, makeReportTarget } from "@/utils/testFactories";

const ALPHA = makeReportTarget({ id: "alpha", name: "Alpha" });
const BETA = makeReportTarget({ id: "beta", name: "Beta" });

describe("groupReports", () => {
  it("groups reports by target and orders groups by their oldest report", () => {
    const reports = [
      makeReport({ id: "a-late", group: ALPHA, createdAt: "2026-12-09T10:00:00Z" }),
      makeReport({ id: "b-only", group: BETA, createdAt: "2026-12-05T10:00:00Z" }),
      makeReport({ id: "a-early", group: ALPHA, createdAt: "2026-12-01T10:00:00Z" }),
    ];

    const groups = groupReports(reports);

    expect(groups.map(({ group }) => group.id)).toEqual(["alpha", "beta"]);
    expect(groups[0]?.reports.map(({ id }) => id)).toEqual(["a-early", "a-late"]);
  });

  it("does not mutate its input", () => {
    const input = [
      makeReport({ id: "late", createdAt: "2026-12-09T10:00:00Z" }),
      makeReport({ id: "early", createdAt: "2026-12-01T10:00:00Z" }),
    ];

    groupReports(input);

    expect(input.map(({ id }) => id)).toEqual(["late", "early"]);
  });

  it("returns nothing for no reports", () => {
    expect(groupReports([])).toEqual([]);
  });
});

describe("actionsFor", () => {
  it("offers Apply new link first and link broken second for a broken link with a code", () => {
    const report = makeReport({ reason: "broken_link", newInviteCode: "x".repeat(22) });

    expect(actionsFor(report)).toEqual({
      primary: "apply_new_link",
      secondary: "mark_broken",
      danger: ["dismiss"],
      note: null,
    });
  });

  it("drops the link broken option when the group is already broken and has a new code", () => {
    const report = makeReport({
      reason: "broken_link",
      newInviteCode: "x".repeat(22),
      group: makeReportTarget({ status: "link_broken" }),
    });

    expect(actionsFor(report)).toEqual({
      primary: "apply_new_link",
      secondary: null,
      danger: ["dismiss"],
      note: null,
    });
  });

  it("suggests link broken for a broken link without a code", () => {
    expect(actionsFor(makeReport({ reason: "broken_link" }))).toEqual({
      primary: "mark_broken",
      secondary: null,
      danger: ["dismiss"],
      note: null,
    });
  });

  it("notes that the group is already broken instead of offering the status", () => {
    const report = makeReport({
      reason: "broken_link",
      group: makeReportTarget({ status: "link_broken" }),
    });

    expect(actionsFor(report)).toEqual({
      primary: null,
      secondary: null,
      danger: ["dismiss"],
      note: "alreadyBroken",
    });
  });

  it("suggests full for a full report on an active group and notes it when already full", () => {
    expect(actionsFor(makeReport({ reason: "full" })).primary).toBe("mark_full");

    const alreadyFull = makeReport({ reason: "full", group: makeReportTarget({ status: "full" }) });
    expect(actionsFor(alreadyFull)).toMatchObject({ primary: null, note: "alreadyFull" });
  });

  it("never offers full for a channel", () => {
    const report = makeReport({ reason: "full", group: makeReportTarget({ kind: "channel" }) });

    expect(actionsFor(report).primary).toBeNull();
  });

  it("suggests active for a not full report and notes it when already active", () => {
    const stillFull = makeReport({
      reason: "not_full",
      group: makeReportTarget({ status: "full" }),
    });
    expect(actionsFor(stillFull).primary).toBe("mark_active");

    expect(actionsFor(makeReport({ reason: "not_full" }))).toMatchObject({
      primary: null,
      note: "alreadyActive",
    });
  });

  it.each(["abusive", "admin_takedown"] as const)(
    "offers only removal and dismissal for %s",
    (reason) => {
      expect(actionsFor(makeReport({ reason }))).toEqual({
        primary: null,
        secondary: null,
        danger: ["remove", "dismiss"],
        note: null,
      });
    },
  );

  it.each(["broken_link", "full", "not_full", "abusive", "admin_takedown"] as const)(
    "offers only dismissal for %s on a removed group",
    (reason) => {
      const report = makeReport({
        reason,
        newInviteCode: reason === "broken_link" ? "x".repeat(22) : null,
        group: makeReportTarget({ status: "soft_deleted" }),
      });

      expect(actionsFor(report)).toEqual({
        primary: null,
        secondary: null,
        danger: ["dismiss"],
        note: null,
      });
    },
  );
});
