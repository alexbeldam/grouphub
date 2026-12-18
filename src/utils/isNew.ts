import type { Group } from "@/types/domain";

const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function isNew(group: Pick<Group, "status" | "listed_at">, now: Date): boolean {
  if (group.status !== "active") {
    return false;
  }

  return now.getTime() - Date.parse(group.listed_at) <= NEW_WINDOW_MS;
}
