import Fuse from "fuse.js";
import { compareGroups } from "@/utils/compareGroups";
import type { Group, GroupKind, GroupStatus } from "@/types/domain";

export type AvailabilityFilter = GroupStatus;
export type OwnershipFilter = "official" | "community";

export interface GroupFilters {
  kind: GroupKind | null;
  availability: AvailabilityFilter | null;
  ownership: OwnershipFilter | null;
}

export const EMPTY_FILTERS: GroupFilters = {
  kind: null,
  availability: null,
  ownership: null,
};

const MIN_QUERY_LENGTH = 2;

export function isSearchQuery(query: string): boolean {
  return query.trim().length >= MIN_QUERY_LENGTH;
}

export function hasActiveFilters(filters: GroupFilters): boolean {
  return filters.kind !== null || filters.availability !== null || filters.ownership !== null;
}

function matchesFilters(group: Group, filters: GroupFilters): boolean {
  if (filters.kind !== null && group.kind !== filters.kind) {
    return false;
  }

  if (filters.availability !== null && group.status !== filters.availability) {
    return false;
  }

  if (filters.ownership === null) {
    return true;
  }

  return group.is_official === (filters.ownership === "official");
}

export type GroupFilter = (query: string, filters: GroupFilters) => Group[];

export function createGroupFilter(groups: Group[]): GroupFilter {
  const index = new Fuse(groups, {
    ignoreDiacritics: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
    threshold: 0.3,
    keys: [
      { name: "name", weight: 0.5 },
      { name: "categories.name", weight: 0.3 },
      { name: "description", weight: 0.2 },
    ],
  });

  return (query, filters) => {
    const searched = isSearchQuery(query)
      ? index.search(query.trim()).map(({ item }) => item)
      : groups;

    return searched.filter((group) => matchesFilters(group, filters)).sort(compareGroups);
  };
}
