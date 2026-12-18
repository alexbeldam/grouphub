import {
  formatPhoneNumberIntl,
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
} from "react-phone-number-input/min";
import type { Country } from "react-phone-number-input/min";

export const DEFAULT_COUNTRY: Country = "BR";

export interface CountryOption {
  code: Country;
  name: string;
  dial: string;
}

export function isCompletePhone(value: string): boolean {
  return value !== "" && isValidPhoneNumber(value);
}

const MOBILE_WITH_NINE = /^\+55(\d{2})9(\d{8})$/;

export function numberWithoutNinthDigit(e164: string): string | null {
  const match = MOBILE_WITH_NINE.exec(e164);
  return match ? `55${match[1]}${match[2]}` : null;
}

export function countryOptions(): CountryOption[] {
  const names = new Intl.DisplayNames(["pt-BR"], { type: "region" });
  return getCountries()
    .map((code) => ({
      code,
      name: names.of(code) ?? code,
      dial: `+${getCountryCallingCode(code)}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function formatPhoneForReading(e164: string): string {
  return formatPhoneNumberIntl(e164) || e164;
}
