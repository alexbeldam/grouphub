import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/utils/cn";
import type { ListingKind } from "../../../../supabase/functions/_shared/domain.ts";
import {
  detectInviteKind,
  extractInviteCode,
} from "../../../../supabase/functions/_shared/invite-code.ts";

interface InviteFieldProps {
  id: string;
  kind: ListingKind;
  value: string;
  onChange: (value: string) => void;
  onKindChange: (kind: ListingKind) => void;
  disabled?: boolean;
  error?: string;
  label?: string;
  hint?: string;
}

export function InviteField({
  id,
  kind,
  value,
  onChange,
  onKindChange,
  disabled = false,
  error,
  label,
  hint,
}: InviteFieldProps) {
  const { t } = useTranslation();
  const [touched, setTouched] = useState(false);
  const result = extractInviteCode(value, kind);
  const invalidKey = result.ok ? null : result.error;
  const localMessage =
    touched && value.trim() !== "" && invalidKey !== null
      ? t(
          invalidKey === "WRONG_LINK_TYPE"
            ? "errors.wrongLinkType"
            : `fields.inviteInvalid_${kind}`,
        )
      : undefined;
  const message = error ?? localMessage;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  const handleChange = (next: string) => {
    onChange(next);
    const detected = detectInviteKind(next);
    if (detected !== null && detected !== kind) {
      onKindChange(detected);
    }
  };

  return (
    <div className='flex flex-col gap-1.5'>
      <Label htmlFor={id} className='text-sm font-medium'>
        {label ?? t("fields.invite")}
      </Label>
      <Input
        id={id}
        type='text'
        value={value}
        disabled={disabled}
        autoComplete='off'
        autoCapitalize='off'
        spellCheck={false}
        aria-invalid={message !== undefined}
        aria-describedby={`${hintId} ${errorId}`}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={() => setTouched(true)}
        className={cn(
          "min-h-11 border-border-strong bg-card px-3",
          message && "border-status-danger",
        )}
      />
      <p id={hintId} className='text-[13px] text-muted-foreground'>
        {hint ?? t("fields.inviteHint")}
      </p>
      <FieldError id={errorId} message={message} />
    </div>
  );
}
