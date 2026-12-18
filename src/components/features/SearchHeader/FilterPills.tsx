import { Check, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { LegendButton } from "@/components/features/LegendButton/LegendButton";
import { Button } from "@/components/ui/button";
import { useScrollEdges } from "@/hooks/scrollEdges";
import { cn } from "@/utils/cn";
import type { AvailabilityFilter, GroupFilters, OwnershipFilter } from "@/utils/filterGroups";
import type { GroupKind } from "@/types/domain";

const SCROLL_STEP_PX = 200;

interface FilterPillsProps {
  filters: GroupFilters;
  onToggleKind: (kind: GroupKind) => void;
  onToggleAvailability: (availability: AvailabilityFilter) => void;
  onToggleOwnership: (ownership: OwnershipFilter) => void;
  onReset: () => void;
  isFiltering: boolean;
  disabled: boolean;
}

interface PillProps {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}

function Pill({ label, selected, disabled, onPress }: PillProps) {
  return (
    <span className='flex min-h-11 snap-start items-center'>
      <button
        type='button'
        aria-pressed={selected}
        disabled={disabled}
        onClick={onPress}
        className={cn(
          "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring enabled:active:scale-97 enabled:active:bg-secondary disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none motion-reduce:active:scale-100",
          selected
            ? "border-primary bg-primary text-primary-foreground enabled:hover:bg-primary/80"
            : "border-border-strong bg-card",
        )}
      >
        {selected && <Check size={14} aria-hidden='true' />}
        {label}
      </button>
    </span>
  );
}

interface ScrollControlProps {
  side: "start" | "end";
  label: string;
  onPress: () => void;
}

function ScrollControl({ side, label, onPress }: ScrollControlProps) {
  const Icon = side === "start" ? ChevronLeft : ChevronRight;

  return (
    <button
      type='button'
      tabIndex={-1}
      aria-hidden='true'
      aria-label={label}
      onClick={onPress}
      className={cn(
        "pointer-events-none absolute top-1/2 z-10 flex size-8 before:absolute before:-inset-1.5 before:content-[''] -translate-y-1/2 items-center justify-center rounded-full border border-border-strong bg-card text-foreground opacity-0 shadow-md transition-opacity group-hover/bar:pointer-events-auto group-hover/bar:opacity-100 group-has-focus-visible/bar:pointer-events-auto group-has-focus-visible/bar:opacity-100 hover:bg-muted active:bg-secondary motion-reduce:transition-none",
        side === "start" ? "left-0" : "right-0",
      )}
    >
      <Icon size={20} aria-hidden='true' />
    </button>
  );
}

function Separator() {
  return <span aria-hidden='true' className='mx-1 h-5 w-px shrink-0 bg-border' />;
}

export function FilterPills({
  filters,
  onToggleKind,
  onToggleAvailability,
  onToggleOwnership,
  onReset,
  isFiltering,
  disabled,
}: FilterPillsProps) {
  const { t } = useTranslation();
  const showFull = filters.kind !== "channel";
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { canScrollStart, canScrollEnd } = useScrollEdges(
    scrollerRef,
    `${showFull}-${isFiltering}`,
  );
  const scrollByStep = (direction: 1 | -1) =>
    scrollerRef.current?.scrollBy({ left: direction * SCROLL_STEP_PX });

  return (
    <div className='flex items-center'>
      <div
        data-start={canScrollStart}
        data-end={canScrollEnd}
        className='group/bar relative min-w-0 flex-1'
      >
        {canScrollStart && (
          <ScrollControl
            side='start'
            label={t("filters.scrollStart")}
            onPress={() => scrollByStep(-1)}
          />
        )}
        <div
          ref={scrollerRef}
          className='-ml-4 flex snap-x snap-mandatory scroll-pl-4 scroll-smooth items-center gap-2 overflow-x-auto pl-4 [--fade-end:0px] [--fade-start:0px] [mask-image:linear-gradient(to_right,transparent_0,black_var(--fade-start),black_calc(100%-var(--fade-end)),transparent_100%)] scrollbar-none group-data-[end=true]/bar:[--fade-end:20px] group-data-[start=true]/bar:[--fade-start:20px] motion-reduce:scroll-auto md:-ml-6 md:scroll-pl-6 md:pl-6 [&::-webkit-scrollbar]:hidden'
        >
          <div
            role='group'
            aria-label={t("filters.kind.label")}
            className='flex items-center gap-2'
          >
            <Pill
              label={t("filters.kind.group")}
              selected={filters.kind === "group"}
              disabled={disabled}
              onPress={() => onToggleKind("group")}
            />
            <Pill
              label={t("filters.kind.channel")}
              selected={filters.kind === "channel"}
              disabled={disabled}
              onPress={() => onToggleKind("channel")}
            />
          </div>
          <Separator />
          <div
            role='group'
            aria-label={t("filters.availability.label")}
            className='flex items-center gap-2'
          >
            <Pill
              label={t("filters.availability.active")}
              selected={filters.availability === "active"}
              disabled={disabled}
              onPress={() => onToggleAvailability("active")}
            />
            {showFull && (
              <Pill
                label={t("filters.availability.full")}
                selected={filters.availability === "full"}
                disabled={disabled}
                onPress={() => onToggleAvailability("full")}
              />
            )}
            <Pill
              label={t("filters.availability.link_broken")}
              selected={filters.availability === "link_broken"}
              disabled={disabled}
              onPress={() => onToggleAvailability("link_broken")}
            />
          </div>
          <Separator />
          <div
            role='group'
            aria-label={t("filters.ownership.label")}
            className='flex items-center gap-2'
          >
            <Pill
              label={t("filters.ownership.official")}
              selected={filters.ownership === "official"}
              disabled={disabled}
              onPress={() => onToggleOwnership("official")}
            />
            <Pill
              label={t("filters.ownership.community")}
              selected={filters.ownership === "community"}
              disabled={disabled}
              onPress={() => onToggleOwnership("community")}
            />
          </div>
          {isFiltering && (
            <Button
              type='button'
              variant='accent'
              onClick={onReset}
              className='h-11 shrink-0 gap-2 px-3.5'
            >
              <RotateCcw size={16} aria-hidden='true' />
              {t("filters.reset")}
            </Button>
          )}
        </div>
        {canScrollEnd && (
          <ScrollControl
            side='end'
            label={t("filters.scrollEnd")}
            onPress={() => scrollByStep(1)}
          />
        )}
      </div>
      {!disabled && <LegendButton />}
    </div>
  );
}
