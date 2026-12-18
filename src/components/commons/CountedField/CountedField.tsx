import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/utils/cn";

interface CountedFieldProps extends Omit<ComponentProps<"input">, "id" | "max"> {
  id: string;
  label: string;
  max: number;
  count: number;
  multiline?: boolean;
  error?: string;
}

export function CountedField({
  id,
  label,
  max,
  count,
  multiline = false,
  error,
  className,
  ...control
}: CountedFieldProps) {
  const { t } = useTranslation();
  const errorId = `${id}-error`;
  const controlClass = cn(
    "min-h-11 border-border-strong bg-card px-3 text-base",
    error && "border-status-danger",
    className,
  );

  return (
    <div className='flex flex-col gap-1.5'>
      <div className='flex items-baseline justify-between gap-2'>
        <Label htmlFor={id} className='text-sm font-medium'>
          {label}
        </Label>
        <span
          className={cn(
            "text-xs tabular-nums text-muted-foreground",
            count > max && "font-semibold text-status-danger",
          )}
        >
          {t("fields.counter", { count, max })}
        </span>
      </div>
      {multiline ? (
        <Textarea
          id={id}
          aria-invalid={error !== undefined}
          aria-describedby={errorId}
          className={cn(controlClass, "min-h-24 py-2.5")}
          {...(control as ComponentProps<"textarea">)}
        />
      ) : (
        <Input
          id={id}
          aria-invalid={error !== undefined}
          aria-describedby={errorId}
          className={controlClass}
          {...control}
        />
      )}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
