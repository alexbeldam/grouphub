import Fuse from "fuse.js";
import { compareGroups } from "@/utils/compareGroups";
import { isSearchQuery } from "@/utils/filterGroups";
import type { AdminGroup, AdminGroupStatus, GroupKind } from "@/types/domain";

export interface AdminGroupFilters {
  status: AdminGroupStatus | null;
  kind: GroupKind | null;
  official: boolean | null;
}

export const EMPTY_ADMIN_FILTERS: AdminGroupFilters = {
  status: null,
  kind: null,
  official: null,
};

export function hasActiveAdminFilters(filters: AdminGroupFilters): boolean {
  return filters.status !== null || filters.kind !== null || filters.official !== null;
}

function matches(group: AdminGroup, filters: AdminGroupFilters): boolean {
  return (
    (filters.status === null || group.status === filters.status) &&
    (filters.kind === null || group.kind === filters.kind) &&
    (filters.official === null || group.is_official === filters.official)
  );
}

export function filterAdminGroups(
  groups: AdminGroup[],
  query: string,
  filters: AdminGroupFilters,
): AdminGroup[] {
  const searched = isSearchQuery(query)
    ? new Fuse(groups, {
        ignoreDiacritics: true,
        ignoreLocation: true,
        minMatchCharLength: 2,
        threshold: 0.3,
        keys: [
          { name: "name", weight: 0.5 },
          { name: "categories.name", weight: 0.3 },
          { name: "description", weight: 0.2 },
        ],
      })
        .search(query.trim())
        .map(({ item }) => item)
    : groups;

  return searched.filter((group) => matches(group, filters)).sort(compareGroups);
}
