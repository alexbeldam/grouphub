import { z } from "zod";
import type { ExistingGroupInput, GroupIdeaInput, CategoryRef } from "@/services/suggestion";
import type { CategoryChoice } from "@/types/domain";
import {
  categoryNameField,
  contactPair,
  PHONE_MESSAGE_BY_ISSUE,
  descriptionField,
  nameField,
  pitchField,
  type ContactPair,
} from "@/utils/formRules";
import { LISTING_KINDS, type ListingKind } from "../../supabase/functions/_shared/domain.ts";
import { extractInviteCode } from "../../supabase/functions/_shared/invite-code.ts";

export interface AdminFormValues {
  kind: ListingKind;
  name: string;
  category: CategoryChoice | null;
  invite: string;
  description: string;
  contact: ContactPair;
  declaration: boolean;
}

export interface IdeaFormValues {
  name: string;
  category: CategoryChoice | null;
  pitch: string;
  contact: ContactPair;
}

const EMPTY_CONTACT: ContactPair = { contactWhatsapp: "", isContactConsented: false };

export const EMPTY_ADMIN_VALUES: AdminFormValues = {
  kind: "group",
  name: "",
  category: null,
  invite: "",
  description: "",
  contact: EMPTY_CONTACT,
  declaration: false,
};

export const EMPTY_IDEA_VALUES: IdeaFormValues = {
  name: "",
  category: null,
  pitch: "",
  contact: EMPTY_CONTACT,
};

const MESSAGE = {
  name: "fields.nameInvalid",
  description: "fields.descriptionInvalid",
  pitch: "fields.pitchInvalid",
  category: "fields.categoryRequired",
  inviteRequired: "fields.inviteRequired",
  wrongLinkType: "errors.wrongLinkType",
  phone: "phone.invalid",
  consent: "phone.consentRequired",
  declaration: "suggest.admin.declarationRequired",
} as const;

export const categoryChoiceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("existing"), categoryId: z.string() }),
  z.object({ kind: z.literal("new"), name: z.string() }),
]);

const contactSchema = z.object({
  contactWhatsapp: z.string(),
  isContactConsented: z.boolean(),
});

type Context = z.RefinementCtx;

function flag(context: Context, path: (string | number)[], message: string): void {
  context.addIssue({ code: "custom", path, message });
}

export function checkName(name: string, context: Context): void {
  if (!nameField.safeParse(name).success) {
    flag(context, ["name"], MESSAGE.name);
  }
}

export function checkCategory(category: CategoryChoice | null, context: Context): void {
  if (category === null) {
    flag(context, ["category"], MESSAGE.category);
    return;
  }
  const valid =
    category.kind === "existing"
      ? category.categoryId !== ""
      : categoryNameField.safeParse(category.name).success;
  if (!valid) {
    flag(context, ["category"], MESSAGE.category);
  }
}

function checkContact(contact: ContactPair, context: Context, required: boolean): void {
  if (required && contact.contactWhatsapp === "") {
    flag(context, ["contact", "contactWhatsapp"], MESSAGE.phone);
    return;
  }
  const result = contactPair.safeParse(contact);
  if (result.success) {
    return;
  }
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    flag(
      context,
      ["contact", String(field)],
      field === "contactWhatsapp"
        ? (PHONE_MESSAGE_BY_ISSUE[issue.message] ?? MESSAGE.phone)
        : MESSAGE.consent,
    );
  }
}

export function checkInvite(invite: string, kind: ListingKind, context: Context): void {
  if (invite.trim() === "") {
    flag(context, ["invite"], MESSAGE.inviteRequired);
    return;
  }
  const result = extractInviteCode(invite, kind);
  if (result.ok) {
    return;
  }
  flag(
    context,
    ["invite"],
    result.error === "WRONG_LINK_TYPE" ? MESSAGE.wrongLinkType : `fields.inviteInvalid_${kind}`,
  );
}

export function checkDescription(description: string, context: Context): void {
  if (description.trim() !== "" && !descriptionField.safeParse(description).success) {
    flag(context, ["description"], MESSAGE.description);
  }
}

export const adminFormSchema = z
  .object({
    kind: z.enum(LISTING_KINDS),
    name: z.string(),
    category: categoryChoiceSchema.nullable(),
    invite: z.string(),
    description: z.string(),
    contact: contactSchema,
    declaration: z.boolean(),
  })
  .superRefine((values, context) => {
    checkName(values.name, context);
    checkCategory(values.category, context);
    checkInvite(values.invite, values.kind, context);
    checkDescription(values.description, context);
    checkContact(values.contact, context, true);
    if (!values.declaration) {
      flag(context, ["declaration"], MESSAGE.declaration);
    }
  });

export const ideaFormSchema = z
  .object({
    name: z.string(),
    category: categoryChoiceSchema.nullable(),
    pitch: z.string(),
    contact: contactSchema,
  })
  .superRefine((values, context) => {
    checkName(values.name, context);
    checkCategory(values.category, context);
    if (!pitchField.safeParse(values.pitch).success) {
      flag(context, ["pitch"], MESSAGE.pitch);
    }
    checkContact(values.contact, context, false);
  });

function toCategoryRef(category: CategoryChoice): CategoryRef {
  return category.kind === "existing"
    ? { categoryId: category.categoryId }
    : { suggestedCategoryName: category.name.trim() };
}

export function toExistingInput(values: AdminFormValues): ExistingGroupInput | null {
  if (!adminFormSchema.safeParse(values).success || values.category === null) {
    return null;
  }
  const invite = extractInviteCode(values.invite, values.kind);
  if (!invite.ok) {
    return null;
  }
  const description = values.description.trim();
  return {
    kind: values.kind,
    groupName: values.name.trim(),
    category: toCategoryRef(values.category),
    description: description === "" ? null : description,
    inviteCode: invite.code,
    contactWhatsapp: values.contact.contactWhatsapp,
  };
}

export function toIdeaInput(values: IdeaFormValues): GroupIdeaInput | null {
  if (!ideaFormSchema.safeParse(values).success || values.category === null) {
    return null;
  }
  return {
    groupName: values.name.trim(),
    category: toCategoryRef(values.category),
    pitch: values.pitch.trim(),
    contactWhatsapp: values.contact.contactWhatsapp === "" ? null : values.contact.contactWhatsapp,
  };
}
