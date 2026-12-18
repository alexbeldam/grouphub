import { ApiError } from "./error-codes.ts";

export interface TextBounds {
  min: number;
  max: number;
}

export type OptionalTextResult = { valid: true; value: string | null } | { valid: false };

export const NAME_BOUNDS: TextBounds = { min: 3, max: 100 };
export const CATEGORY_NAME_BOUNDS: TextBounds = { min: 2, max: 50 };
export const DESCRIPTION_BOUNDS: TextBounds = { min: 10, max: 300 };
export const PITCH_BOUNDS: TextBounds = { min: 20, max: 300 };
export const DETAILS_BOUNDS: TextBounds = { min: 10, max: 300 };

const E164_PATTERN = /^\+[1-9][0-9]{7,14}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isWithin(value: string, bounds: TextBounds): boolean {
  const length = [...value].length;
  return length >= bounds.min && length <= bounds.max;
}

export function requiredText(value: unknown, bounds: TextBounds): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return isWithin(trimmed, bounds) ? trimmed : null;
}

export function optionalText(value: unknown, bounds: TextBounds): OptionalTextResult {
  if (value === undefined || value === null) {
    return { valid: true, value: null };
  }
  if (typeof value !== "string") {
    return { valid: false };
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return { valid: true, value: null };
  }
  return isWithin(trimmed, bounds) ? { valid: true, value: trimmed } : { valid: false };
}

export function isE164(value: unknown): value is string {
  return typeof value === "string" && E164_PATTERN.test(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export interface ContactChoice {
  contactWhatsapp: string | null;
  isContactConsented: boolean;
}

export interface ContactOptions {
  required: boolean;
}

type Body = Record<string, unknown>;

function invalid(field: string): ApiError {
  return new ApiError("INVALID_PAYLOAD", field);
}

function readPhone(raw: unknown): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  if (typeof raw !== "string") {
    throw invalid("contact_whatsapp");
  }
  const phone = raw.trim();
  if (phone === "") {
    return null;
  }
  if (!isE164(phone)) {
    throw invalid("contact_whatsapp");
  }
  return phone;
}

export function readContactChoice(body: Body, { required }: ContactOptions): ContactChoice {
  const contactWhatsapp = readPhone(body["contact_whatsapp"]);
  if (contactWhatsapp === null && required) {
    throw invalid("contact_whatsapp");
  }

  const consent = body["is_contact_consented"] ?? false;
  if (typeof consent !== "boolean" || consent !== (contactWhatsapp !== null)) {
    throw invalid("is_contact_consented");
  }
  return { contactWhatsapp, isContactConsented: consent };
}

export function assertAdminClaim(body: Body, field: string): void {
  if (body[field] !== true) {
    throw invalid(field);
  }
}
