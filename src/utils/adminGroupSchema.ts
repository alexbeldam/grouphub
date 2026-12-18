import { z } from "zod";
import type { AdminGroupInput } from "@/services/adminGroups";
import { ADMIN_GROUP_STATUSES, type CategoryChoice } from "@/types/domain";
import {
  categoryChoiceSchema,
  checkCategory,
  checkDescription,
  checkInvite,
  checkName,
} from "@/utils/suggestionSchemas";
import { LISTING_KINDS, type ListingKind } from "../../supabase/functions/_shared/domain.ts";
import { extractInviteCode } from "../../supabase/functions/_shared/invite-code.ts";

export interface AdminGroupFormValues {
  kind: ListingKind;
  name: string;
  category: CategoryChoice | null;
  invite: string;
  description: string;
  isOfficial: boolean;
  status: (typeof ADMIN_GROUP_STATUSES)[number];
}

export const EMPTY_ADMIN_GROUP_VALUES: AdminGroupFormValues = {
  kind: "group",
  name: "",
  category: null,
  invite: "",
  description: "",
  isOfficial: false,
  status: "active",
};

export const adminGroupSchema = z
  .object({
    kind: z.enum(LISTING_KINDS),
    name: z.string(),
    category: categoryChoiceSchema.nullable(),
    invite: z.string(),
    description: z.string(),
    isOfficial: z.boolean(),
    status: z.enum(ADMIN_GROUP_STATUSES),
  })
  .superRefine((values, context) => {
    checkName(values.name, context);
    checkCategory(values.category, context);
    checkInvite(values.invite, values.kind, context);
    checkDescription(values.description, context);
    if (values.kind === "channel" && values.status === "full") {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "admin.groups.editor.channelNotFull",
      });
    }
  });

function trimmedCategory(category: CategoryChoice): CategoryChoice {
  return category.kind === "new" ? { kind: "new", name: category.name.trim() } : category;
}

export function toAdminGroupInput(values: AdminGroupFormValues): AdminGroupInput | null {
  if (!adminGroupSchema.safeParse(values).success || values.category === null) {
    return null;
  }

  const invite = extractInviteCode(values.invite, values.kind);
  if (!invite.ok) {
    return null;
  }

  const description = values.description.trim();

  return {
    kind: values.kind,
    name: values.name.trim(),
    description: description === "" ? null : description,
    inviteCode: invite.code,
    isOfficial: values.isOfficial,
    status: values.status,
    category: trimmedCategory(values.category),
  };
}
