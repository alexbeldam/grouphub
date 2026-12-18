import { DEFAULT_LOCALE } from "@/i18n";
import type { Group } from "@/types/domain";

type Sortable = Pick<Group, "is_official" | "listed_at" | "name">;

export function compareGroups(a: Sortable, b: Sortable): number {
  if (a.is_official !== b.is_official) {
    return a.is_official ? -1 : 1;
  }

  const listedDifference = Date.parse(b.listed_at) - Date.parse(a.listed_at);

  if (listedDifference !== 0) {
    return listedDifference;
  }

  return a.name.localeCompare(b.name, DEFAULT_LOCALE);
}
