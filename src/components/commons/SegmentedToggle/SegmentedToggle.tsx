import { Check } from "lucide-react";
import { useId } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { Label } from "@/components/ui/label";
import { RadioGroup } from "@/components/ui/radio-group";

interface SegmentedToggleProps<T extends string> {
  label: string;
  options: readonly T[];
  optionLabel: (option: T) => string;
  value: T;
  onChange: (option: T) => void;
  disabled?: boolean;
}

export function SegmentedToggle<T extends string>({
  label,
  options,
  optionLabel,
  value,
  onChange,
  disabled = false,
}: SegmentedToggleProps<T>) {
  const labelId = useId();

  return (
    <div className='flex flex-col gap-1.5'>
      <Label id={labelId} className='text-sm font-medium'>
        {label}
      </Label>
      <RadioGroup
        aria-labelledby={labelId}
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          const option = options.find((candidate) => candidate === next);
          if (option !== undefined) {
            onChange(option);
          }
        }}
        className='grid-cols-2 gap-0.75 rounded-lg border border-border-strong bg-card p-0.75'
      >
        {options.map((option) => (
          <RadioGroupPrimitive.Item
            key={option}
            value={option}
            className='flex min-h-11 items-center justify-center gap-1.5 rounded-md text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:font-semibold data-[state=checked]:text-primary-foreground'
          >
            {value === option ? <Check size={14} aria-hidden='true' /> : null}
            {optionLabel(option)}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroup>
    </div>
  );
}
