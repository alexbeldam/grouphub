import { Check } from "lucide-react";
import { cn } from "@/utils/cn";

interface FilterPillProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export function FilterPill({ label, selected, onPress, disabled = false }: FilterPillProps) {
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
        {selected ? <Check size={14} aria-hidden='true' /> : null}
        {label}
      </button>
    </span>
  );
}
