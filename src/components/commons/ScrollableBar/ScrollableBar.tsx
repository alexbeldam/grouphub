import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useScrollEdges } from "@/hooks/scrollEdges";
import { cn } from "@/utils/cn";

const SCROLL_STEP_PX = 200;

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
        "pointer-events-none absolute top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border-strong bg-card text-foreground opacity-0 shadow-md transition-opacity group-hover/bar:pointer-events-auto group-hover/bar:opacity-100 group-has-focus-visible/bar:pointer-events-auto group-has-focus-visible/bar:opacity-100 hover:bg-muted active:bg-secondary motion-reduce:transition-none",
        side === "start" ? "left-0" : "right-0",
      )}
    >
      <Icon size={20} aria-hidden='true' />
    </button>
  );
}

interface ScrollableBarProps {
  contentKey: string;
  children: ReactNode;
}

export function ScrollableBar({ contentKey, children }: ScrollableBarProps) {
  const { t } = useTranslation();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { canScrollStart, canScrollEnd } = useScrollEdges(scrollerRef, contentKey);
  const scrollByStep = (direction: 1 | -1) =>
    scrollerRef.current?.scrollBy({ left: direction * SCROLL_STEP_PX });

  return (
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
        className='-ml-4 flex snap-x snap-mandatory scroll-pl-4 scroll-smooth items-center gap-2 overflow-x-auto pl-4 [--fade-end:0px] [--fade-start:0px] mask-[linear-gradient(to_right,transparent_0,black_var(--fade-start),black_calc(100%-var(--fade-end)),transparent_100%)] scrollbar-none group-data-[end=true]/bar:[--fade-end:20px] group-data-[start=true]/bar:[--fade-start:20px] motion-reduce:scroll-auto md:-ml-6 md:scroll-pl-6 md:pl-6 [&::-webkit-scrollbar]:hidden'
      >
        {children}
      </div>
      {canScrollEnd && (
        <ScrollControl side='end' label={t("filters.scrollEnd")} onPress={() => scrollByStep(1)} />
      )}
    </div>
  );
}
