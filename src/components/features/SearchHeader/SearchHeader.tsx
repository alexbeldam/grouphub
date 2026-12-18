import { useEffect, useRef, useState } from "react";
import { FilterPills } from "@/components/features/SearchHeader/FilterPills";
import { SearchInput } from "@/components/features/SearchHeader/SearchInput";
import { cn } from "@/utils/cn";
import type { AvailabilityFilter, GroupFilters, OwnershipFilter } from "@/utils/filterGroups";
import type { GroupKind } from "@/types/domain";

const SCROLLED_THRESHOLD_PX = 60;

export interface SearchHeaderProps {
  query: string;
  onQueryChange: (query: string) => void;
  filters: GroupFilters;
  onToggleKind: (kind: GroupKind) => void;
  onToggleAvailability: (availability: AvailabilityFilter) => void;
  onToggleOwnership: (ownership: OwnershipFilter) => void;
  onReset: () => void;
  isFiltering: boolean;
  disabled: boolean;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const editable = target.closest("input, textarea, select, [contenteditable='true']");

  return editable !== null || target.closest("[role='dialog']") !== null;
}

export function SearchHeader({
  query,
  onQueryChange,
  filters,
  onToggleKind,
  onToggleAvailability,
  onToggleOwnership,
  onReset,
  isFiltering,
  disabled,
}: SearchHeaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const focusOnSlash = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (isTypingTarget(event.target) || inputRef.current?.disabled) {
        return;
      }

      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener("keydown", focusOnSlash);

    return () => window.removeEventListener("keydown", focusOnSlash);
  }, []);

  useEffect(() => {
    const updateScrolled = () => setScrolled(window.scrollY > SCROLLED_THRESHOLD_PX);

    window.addEventListener("scroll", updateScrolled, { passive: true });

    return () => window.removeEventListener("scroll", updateScrolled);
  }, []);

  return (
    <div
      className={cn(
        "sticky top-0 z-10 space-y-1 border-b bg-background px-4 pt-2 pb-1 md:px-6",
        scrolled ? "border-border" : "border-transparent",
      )}
    >
      <SearchInput
        query={query}
        onQueryChange={onQueryChange}
        disabled={disabled}
        inputRef={inputRef}
      />
      <FilterPills
        filters={filters}
        onToggleKind={onToggleKind}
        onToggleAvailability={onToggleAvailability}
        onToggleOwnership={onToggleOwnership}
        onReset={onReset}
        isFiltering={isFiltering}
        disabled={disabled}
      />
    </div>
  );
}
