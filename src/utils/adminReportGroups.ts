import type { AdminReport, AdminReportGroup } from "@/types/domain";

export type ReportActionId =
  "apply_new_link" | "mark_active" | "mark_full" | "mark_broken" | "remove" | "dismiss";

export type ReportNote = "alreadyBroken" | "alreadyFull" | "alreadyActive";

export interface ReportActions {
  primary: ReportActionId | null;
  secondary: ReportActionId | null;
  danger: ReportActionId[];
  note: ReportNote | null;
}

const DISMISS_ONLY: ReportActions = {
  primary: null,
  secondary: null,
  danger: ["dismiss"],
  note: null,
};

function compareByAge(first: AdminReport, second: AdminReport): number {
  return first.createdAt.localeCompare(second.createdAt);
}

export function groupReports(reports: readonly AdminReport[]): AdminReportGroup[] {
  const byGroup = new Map<string, AdminReportGroup>();

  for (const report of [...reports].sort(compareByAge)) {
    const existing = byGroup.get(report.group.id);
    if (existing) {
      existing.reports.push(report);
      continue;
    }
    byGroup.set(report.group.id, { group: report.group, reports: [report] });
  }

  return [...byGroup.values()];
}

export function actionsFor(report: AdminReport): ReportActions {
  const { status, kind } = report.group;

  if (status === "soft_deleted") {
    return DISMISS_ONLY;
  }

  switch (report.reason) {
    case "broken_link": {
      const canMarkBroken = status !== "link_broken";
      if (report.newInviteCode !== null) {
        return {
          ...DISMISS_ONLY,
          primary: "apply_new_link",
          secondary: canMarkBroken ? "mark_broken" : null,
        };
      }
      return canMarkBroken
        ? { ...DISMISS_ONLY, primary: "mark_broken" }
        : { ...DISMISS_ONLY, note: "alreadyBroken" };
    }
    case "full": {
      if (status === "full") {
        return { ...DISMISS_ONLY, note: "alreadyFull" };
      }
      return kind === "channel" ? DISMISS_ONLY : { ...DISMISS_ONLY, primary: "mark_full" };
    }
    case "not_full":
      return status === "active"
        ? { ...DISMISS_ONLY, note: "alreadyActive" }
        : { ...DISMISS_ONLY, primary: "mark_active" };
    case "abusive":
    case "admin_takedown":
      return { ...DISMISS_ONLY, danger: ["remove", "dismiss"] };
  }
}
