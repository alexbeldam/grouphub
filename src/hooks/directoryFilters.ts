import { useState } from "react";
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  isSearchQuery,
  type AvailabilityFilter,
  type GroupFilters,
  type OwnershipFilter,
} from "@/utils/filterGroups";
import type { GroupKind } from "@/types/domain";

export interface DirectoryFilters {
  query: string;
  setQuery: (query: string) => void;
  filters: GroupFilters;
  toggleKind: (kind: GroupKind) => void;
  toggleAvailability: (availability: AvailabilityFilter) => void;
  toggleOwnership: (ownership: OwnershipFilter) => void;
  reset: () => void;
  isFiltering: boolean;
}

function toggled<T>(current: T | null, next: T): T | null {
  return current === next ? null : next;
}

export function useDirectoryFilters(): DirectoryFilters {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<GroupFilters>(EMPTY_FILTERS);

  const toggleKind = (kind: GroupKind) =>
    setFilters((current) => {
      const nextKind = toggled(current.kind, kind);
      const clearsFull = nextKind === "channel" && current.availability === "full";

      return {
        ...current,
        kind: nextKind,
        availability: clearsFull ? null : current.availability,
      };
    });

  const toggleAvailability = (availability: AvailabilityFilter) =>
    setFilters((current) => ({
      ...current,
      availability: toggled(current.availability, availability),
    }));

  const toggleOwnership = (ownership: OwnershipFilter) =>
    setFilters((current) => ({
      ...current,
      ownership: toggled(current.ownership, ownership),
    }));

  const reset = () => {
    setQuery("");
    setFilters(EMPTY_FILTERS);
  };

  return {
    query,
    setQuery,
    filters,
    toggleKind,
    toggleAvailability,
    toggleOwnership,
    reset,
    isFiltering: isSearchQuery(query) || hasActiveFilters(filters),
  };
}
