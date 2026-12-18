import { ERROR_CODES, type ErrorCode } from "../../supabase/functions/_shared/error-codes.ts";

export const CLIENT_ERROR_CODES = ["NETWORK"] as const;
export type ClientErrorCode = (typeof CLIENT_ERROR_CODES)[number];
export type FormErrorCode = ErrorCode | ClientErrorCode;

export const FORM_ERROR_KEYS = {
  summary: "errors.formSummary",
  generic: "errors.generic",
} as const;

const ERROR_KEY_BY_CODE: Record<FormErrorCode, string> = {
  ALREADY_LISTED: "errors.alreadyListed",
  ALREADY_SUBMITTED: "errors.alreadySubmitted",
  RATE_LIMITED: "errors.rateLimited",
  TURNSTILE_FAILED: "errors.turnstileFailed",
  INVALID_PAYLOAD: "errors.invalidPayload",
  INVITE_CODE_IN_USE: "errors.inviteCodeInUse",
  CATEGORY_EXISTS: "errors.categoryExists",
  CATEGORY_IN_USE: "errors.categoryInUse",
  GROUP_NOT_AVAILABLE: "errors.groupNotAvailable",
  GROUP_STATUS_CHANGED: "errors.groupStatusChanged",
  WRONG_LINK_TYPE: "errors.wrongLinkType",
  LANDLINE_NUMBER: "errors.landlineNumber",
  MISSING_NINTH_DIGIT: "errors.missingNinthDigit",
  NOT_FOUND: "errors.notFound",
  INTERNAL_ERROR: "errors.internalError",
  NETWORK: "errors.network",
};

const KNOWN_CODES: readonly string[] = [...ERROR_CODES, ...CLIENT_ERROR_CODES];

export function isFormErrorCode(code: unknown): code is FormErrorCode {
  return typeof code === "string" && KNOWN_CODES.includes(code);
}

export function errorKeyFor(code: unknown): string {
  return isFormErrorCode(code) ? ERROR_KEY_BY_CODE[code] : FORM_ERROR_KEYS.generic;
}
