import { ChevronDown, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import PhoneInput from "react-phone-number-input/input";
import type { Country } from "react-phone-number-input/min";
import { useTranslation } from "react-i18next";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { PrivacyNote } from "@/components/commons/PrivacyNote/PrivacyNote";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/utils/cn";
import { countryOptions, DEFAULT_COUNTRY, isCompletePhone } from "@/utils/phone";

interface PhoneFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  optional?: boolean;
  disabled?: boolean;
  error?: string;
}

export function PhoneField({
  id,
  value,
  onChange,
  label,
  optional = false,
  disabled = false,
  error,
}: PhoneFieldProps) {
  const { t } = useTranslation();
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const options = useMemo(countryOptions, []);
  const selected = options.find((option) => option.code === country);
  const incomplete = touched && value !== "" && !isCompletePhone(value);
  const message = error ?? (incomplete ? t("phone.invalid") : undefined);
  const errorId = `${id}-error`;
  const labelText = label ?? t(optional ? "phone.optionalLabel" : "phone.adminLabel");

  return (
    <div className='flex flex-col gap-1.5'>
      <Label htmlFor={id} className='text-sm font-medium'>
        {labelText}
      </Label>
      <div
        className={cn(
          "flex min-h-11 items-stretch rounded-lg border border-border-strong bg-card focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/35",
          message && "border-status-danger",
          disabled && "opacity-50",
        )}
      >
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <Button
              type='button'
              variant='ghost'
              disabled={disabled}
              aria-label={t("phone.country", { name: selected?.name, dial: selected?.dial })}
              className='h-11 gap-1.5 rounded-r-none border-r border-border-strong px-3'
            >
              <span className='text-xs font-semibold'>{country}</span>
              <span className='text-sm text-muted-foreground'>{selected?.dial}</span>
              <ChevronDown size={18} aria-hidden='true' />
            </Button>
          </PopoverTrigger>
          <PopoverContent align='start' className='w-72 border-border-strong p-0'>
            <Command>
              <CommandInput placeholder={t("phone.searchCountry")} />
              <CommandList>
                <CommandEmpty>{t("phone.noCountry")}</CommandEmpty>
                <CommandGroup>
                  {options.map((option) => (
                    <CommandItem
                      key={option.code}
                      value={`${option.name} ${option.dial} ${option.code}`}
                      className='min-h-11'
                      onSelect={() => {
                        setCountry(option.code);
                        setPickerOpen(false);
                      }}
                    >
                      <span className='flex-1'>{option.name}</span>
                      <span className='text-muted-foreground'>{option.dial}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <PhoneInput
          id={id}
          type='tel'
          country={country}
          international={false}
          value={value === "" ? undefined : value}
          onChange={(next) => onChange(next ?? "")}
          onBlur={() => setTouched(true)}
          disabled={disabled}
          inputComponent={Input}
          aria-invalid={message !== undefined}
          aria-describedby={errorId}
          className='h-11 min-w-0 flex-1 rounded-l-none border-0 bg-transparent px-3 text-base focus-visible:ring-0'
        />
      </div>
      <FieldError id={errorId} message={message} />
      <p className='flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground'>
        <Lock size={12} aria-hidden='true' />
        <span>{t("phone.visibleToAdmins")}</span>
        <PrivacyNote />
      </p>
    </div>
  );
}
