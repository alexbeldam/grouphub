import { useTranslation } from "react-i18next";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { PhoneField } from "@/components/commons/PhoneField/PhoneField";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { ContactPair } from "@/utils/formRules";

interface ConsentFieldProps {
  id: string;
  value: ContactPair;
  onChange: (value: ContactPair) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  phoneError?: string;
  consentError?: string;
}

export function ConsentField({
  id,
  value,
  onChange,
  label,
  required = false,
  disabled = false,
  phoneError,
  consentError,
}: ConsentFieldProps) {
  const { t } = useTranslation();
  const phonePresent = value.contactWhatsapp !== "";
  const consentId = `${id}-consent`;
  const consentErrorId = `${consentId}-error`;

  return (
    <div className='flex flex-col gap-1'>
      <PhoneField
        id={`${id}-phone`}
        label={label}
        optional={!required}
        value={value.contactWhatsapp}
        disabled={disabled}
        error={phoneError}
        onChange={(contactWhatsapp) =>
          onChange({
            contactWhatsapp,
            isContactConsented: contactWhatsapp === "" ? false : value.isContactConsented,
          })
        }
      />
      <div aria-live='polite'>
        <div
          className='grid grid-rows-[0fr] data-[open=true]:grid-rows-[1fr] motion-safe:transition-[grid-template-rows] motion-safe:duration-150'
          data-open={phonePresent}
        >
          <div className='-mx-1 overflow-hidden px-1'>
            {phonePresent ? (
              <div className='flex flex-col gap-1'>
                <div className='flex min-h-11 items-start gap-3 py-2.5'>
                  <Checkbox
                    id={consentId}
                    required
                    disabled={disabled}
                    checked={value.isContactConsented}
                    aria-invalid={consentError !== undefined}
                    aria-describedby={consentErrorId}
                    onCheckedChange={(checked) =>
                      onChange({ ...value, isContactConsented: checked === true })
                    }
                  />
                  <Label htmlFor={consentId} className='text-sm leading-5 font-normal'>
                    {t("phone.consent")}
                  </Label>
                </div>
                <FieldError id={consentErrorId} message={consentError} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
