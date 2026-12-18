import { Check } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { Label } from "@/components/ui/label";
import { RadioGroup } from "@/components/ui/radio-group";
import type { ReportReason } from "../../../../supabase/functions/_shared/domain.ts";

interface ReasonPickerProps {
  id: string;
  reasons: readonly ReportReason[];
  value: ReportReason | null;
  onChange: (reason: ReportReason) => void;
  disabled?: boolean;
  error?: string;
}

export function ReasonPicker({
  id,
  reasons,
  value,
  onChange,
  disabled = false,
  error,
}: ReasonPickerProps) {
  const { t } = useTranslation();
  const baseId = useId();
  const errorId = `${id}-error`;

  return (
    <div className='flex flex-col gap-1.5'>
      <Label id={`${id}-label`} className='text-sm font-medium'>
        {t("report.reasonLegend")}
      </Label>
      <RadioGroup
        id={id}
        aria-labelledby={`${id}-label`}
        aria-invalid={error !== undefined}
        aria-describedby={errorId}
        value={value ?? ""}
        disabled={disabled}
        onValueChange={(next) => {
          const reason = reasons.find((candidate) => candidate === next);
          if (reason !== undefined) {
            onChange(reason);
          }
        }}
      >
        {reasons.map((reason) => {
          const titleId = `${baseId}-${reason}-title`;
          const descriptionId = `${baseId}-${reason}-description`;
          return (
            <RadioGroupPrimitive.Item
              key={reason}
              value={reason}
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
              className='flex min-h-14 w-full items-center gap-3 rounded-lg border border-border-strong bg-card p-3 text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-accent dark:data-[state=checked]:border-ring'
            >
              <span className='flex min-w-0 flex-1 flex-col'>
                <span id={titleId} className='text-sm font-semibold'>
                  {t(`report.reasons.${reason}.title`)}
                </span>
                <span id={descriptionId} className='text-[13px] text-muted-foreground'>
                  {t(`report.reasons.${reason}.description`)}
                </span>
              </span>
              {value === reason ? (
                <Check size={20} aria-hidden='true' className='shrink-0 text-accent-foreground' />
              ) : null}
            </RadioGroupPrimitive.Item>
          );
        })}
      </RadioGroup>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
