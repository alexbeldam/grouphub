import { postToFunction, type Payload, type SubmitResult } from "@/services/edgeFunction";
import type { ListingKind, SuggestionType } from "../../supabase/functions/_shared/domain.ts";

export type CategoryRef = { categoryId: string } | { suggestedCategoryName: string };

export interface ExistingGroupInput {
  kind: ListingKind;
  groupName: string;
  category: CategoryRef;
  description: string | null;
  inviteCode: string;
  contactWhatsapp: string;
}

export interface GroupIdeaInput {
  groupName: string;
  category: CategoryRef;
  pitch: string;
  contactWhatsapp: string | null;
}

function categoryFields(category: CategoryRef): Payload {
  return "categoryId" in category
    ? { category_id: category.categoryId }
    : { suggested_category_name: category.suggestedCategoryName };
}

function existingPayload(input: ExistingGroupInput): Payload {
  const type: SuggestionType = "existing_group";
  return {
    suggestion_type: type,
    kind: input.kind,
    group_name: input.groupName,
    ...categoryFields(input.category),
    ...(input.description === null ? {} : { description: input.description }),
    invite_code: input.inviteCode,
    contact_whatsapp: input.contactWhatsapp,
    is_content_attested: true,
    is_contact_consented: true,
  };
}

function ideaPayload(input: GroupIdeaInput): Payload {
  const type: SuggestionType = "group_idea";
  return {
    suggestion_type: type,
    kind: "group",
    group_name: input.groupName,
    ...categoryFields(input.category),
    description: input.pitch,
    ...(input.contactWhatsapp === null ? {} : { contact_whatsapp: input.contactWhatsapp }),
    is_contact_consented: input.contactWhatsapp !== null,
  };
}

export function submitExistingGroup(
  input: ExistingGroupInput,
  turnstileToken: string,
): Promise<SubmitResult> {
  return postToFunction("submit-suggestion", existingPayload(input), turnstileToken);
}

export function submitGroupIdea(
  input: GroupIdeaInput,
  turnstileToken: string,
): Promise<SubmitResult> {
  return postToFunction("submit-suggestion", ideaPayload(input), turnstileToken);
}
