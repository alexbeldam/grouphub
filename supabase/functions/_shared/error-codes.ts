export const ERROR_CODES = [
  "ALREADY_LISTED",
  "ALREADY_SUBMITTED",
  "RATE_LIMITED",
  "TURNSTILE_FAILED",
  "INVALID_PAYLOAD",
  "INVITE_CODE_IN_USE",
  "CATEGORY_EXISTS",
  "CATEGORY_IN_USE",
  "GROUP_NOT_AVAILABLE",
  "GROUP_STATUS_CHANGED",
  "WRONG_LINK_TYPE",
  "LANDLINE_NUMBER",
  "MISSING_NINTH_DIGIT",
  "NOT_FOUND",
  "INTERNAL_ERROR",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const HTTP_STATUS_BY_ERROR_CODE: Record<ErrorCode, number> = {
  ALREADY_LISTED: 409,
  ALREADY_SUBMITTED: 409,
  RATE_LIMITED: 429,
  TURNSTILE_FAILED: 403,
  INVALID_PAYLOAD: 400,
  INVITE_CODE_IN_USE: 409,
  CATEGORY_EXISTS: 409,
  CATEGORY_IN_USE: 409,
  GROUP_NOT_AVAILABLE: 404,
  GROUP_STATUS_CHANGED: 409,
  WRONG_LINK_TYPE: 400,
  LANDLINE_NUMBER: 400,
  MISSING_NINTH_DIGIT: 400,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
};

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly field: string | undefined;

  constructor(code: ErrorCode, field?: string) {
    super(code);
    this.code = code;
    this.field = field;
  }
}
