import { z } from "zod";
import { isCompletePhone } from "./phone";
import {
  CATEGORY_NAME_BOUNDS,
  DESCRIPTION_BOUNDS,
  DETAILS_BOUNDS,
  brazilianNumberIssue,
  isE164,
  NAME_BOUNDS,
  PITCH_BOUNDS,
  type TextBounds,
} from "../../supabase/functions/_shared/validation.ts";

function lengthOf(value: string): number {
  return [...value].length;
}

function requiredTextField(bounds: TextBounds) {
  return z
    .string()
    .trim()
    .refine((value) => lengthOf(value) >= bounds.min && lengthOf(value) <= bounds.max);
}

function optionalTextField(bounds: TextBounds) {
  return z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : value))
    .refine(
      (value) => value === null || (lengthOf(value) >= bounds.min && lengthOf(value) <= bounds.max),
    );
}

export const nameField = requiredTextField(NAME_BOUNDS);
export const categoryNameField = requiredTextField(CATEGORY_NAME_BOUNDS);
export const descriptionField = requiredTextField(DESCRIPTION_BOUNDS);
export const pitchField = requiredTextField(PITCH_BOUNDS);
export const detailsField = optionalTextField(DETAILS_BOUNDS);

const BRAZILIAN_ISSUE_CODES = {
  landline: "LANDLINE_NUMBER",
  missingNinth: "MISSING_NINTH_DIGIT",
} as const;

function phoneIssueCode(phone: string): string | null {
  if (!isE164(phone)) {
    return "INVALID_PAYLOAD";
  }
  const brazilian = brazilianNumberIssue(phone);
  if (brazilian !== null) {
    return BRAZILIAN_ISSUE_CODES[brazilian];
  }
  return isCompletePhone(phone) ? null : "INVALID_PAYLOAD";
}

export const PHONE_MESSAGE_BY_ISSUE: Record<string, string> = {
  LANDLINE_NUMBER: "phone.landline",
  MISSING_NINTH_DIGIT: "phone.missingNinth",
};

export const contactPair = z
  .object({
    contactWhatsapp: z.string(),
    isContactConsented: z.boolean(),
  })
  .superRefine((pair, context) => {
    const phonePresent = pair.contactWhatsapp !== "";
    if (phonePresent) {
      const message = phoneIssueCode(pair.contactWhatsapp);
      if (message !== null) {
        context.addIssue({ code: "custom", path: ["contactWhatsapp"], message });
        return;
      }
    }
    if (pair.isContactConsented !== phonePresent) {
      context.addIssue({
        code: "custom",
        path: ["isContactConsented"],
        message: "INVALID_PAYLOAD",
      });
    }
  });

export type ContactPair = z.infer<typeof contactPair>;
