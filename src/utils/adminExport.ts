import type { AdminCategoryRow, AdminGroupRow } from "@/types/domain";

export interface ExportPayload {
  exported_at: string;
  categories: AdminCategoryRow[];
  groups: AdminGroupRow[];
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

export function exportFileName(date: Date): string {
  const day = `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
  return `ufmgrupos-export-${day}.json`;
}

export function buildExportPayload(
  exportedAt: Date,
  categories: AdminCategoryRow[],
  groups: AdminGroupRow[],
): ExportPayload {
  return {
    exported_at: exportedAt.toISOString(),
    categories,
    groups,
  };
}
