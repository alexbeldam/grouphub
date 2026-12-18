import {
  isOneOf,
  LISTING_KINDS,
  SUGGESTION_TYPES,
  type ListingKind,
  type SuggestionType,
} from "../_shared/domain.ts";
import type { EndpointResult, RequestContext } from "../_shared/endpoint.ts";
import { ApiError } from "../_shared/error-codes.ts";
import { extractInviteCode } from "../_shared/invite-code.ts";
import {
  CATEGORY_NAME_BOUNDS,
  DESCRIPTION_BOUNDS,
  assertAdminClaim,
  isUuid,
  NAME_BOUNDS,
  optionalText,
  PITCH_BOUNDS,
  readContactChoice,
  requiredText,
} from "../_shared/validation.ts";

export interface NewSubmission {
  kind: ListingKind;
  categoryId: string | null;
  suggestedCategoryName: string | null;
  suggestionType: SuggestionType;
  groupName: string;
  description: string | null;
  inviteCode: string | null;
  isContentAttested: boolean;
  contactWhatsapp: string | null;
  isContactConsented: boolean;
  ipHash: string;
}

export type InsertOutcome =
  "inserted" | "duplicate_invite_code" | "rate_limited" | "unknown_category";

export interface SuggestionStore {
  isInviteCodeListed(code: string): Promise<boolean>;
  isInviteCodePending(code: string): Promise<boolean>;
  insertSubmission(submission: NewSubmission): Promise<InsertOutcome>;
}

interface CategoryChoice {
  categoryId: string | null;
  suggestedCategoryName: string | null;
}

type Body = Record<string, unknown>;

function invalid(field: string): ApiError {
  return new ApiError("INVALID_PAYLOAD", field);
}

function readSuggestionType(body: Body): SuggestionType {
  const value = body["suggestion_type"];
  if (!isOneOf(SUGGESTION_TYPES, value)) {
    throw invalid("suggestion_type");
  }
  return value;
}

function readKind(body: Body, type: SuggestionType): ListingKind {
  const value = body["kind"] ?? "group";
  if (!isOneOf(LISTING_KINDS, value) || (type === "group_idea" && value !== "group")) {
    throw invalid("kind");
  }
  return value;
}

function readCategory(body: Body): CategoryChoice {
  const categoryId = body["category_id"] ?? null;
  const proposedName = body["suggested_category_name"] ?? null;
  if ((categoryId === null) === (proposedName === null)) {
    throw invalid("category_id");
  }

  if (categoryId !== null) {
    if (!isUuid(categoryId)) {
      throw invalid("category_id");
    }
    return { categoryId, suggestedCategoryName: null };
  }

  const suggestedCategoryName = requiredText(proposedName, CATEGORY_NAME_BOUNDS);
  if (suggestedCategoryName === null) {
    throw invalid("category_id");
  }
  return { categoryId: null, suggestedCategoryName };
}

function readDescription(body: Body, type: SuggestionType): string | null {
  if (type === "group_idea") {
    const pitch = requiredText(body["description"], PITCH_BOUNDS);
    if (pitch === null) {
      throw invalid("description");
    }
    return pitch;
  }

  const description = optionalText(body["description"], DESCRIPTION_BOUNDS);
  if (!description.valid) {
    throw invalid("description");
  }
  return description.value;
}

function readInviteCode(body: Body, kind: ListingKind): string {
  const raw = body["invite_code"];
  if (typeof raw !== "string") {
    throw invalid("invite_code");
  }

  const extracted = extractInviteCode(raw, kind);
  if (!extracted.ok) {
    throw new ApiError(extracted.error, "invite_code");
  }
  return extracted.code;
}

function readAdminDeclaration(body: Body, type: SuggestionType): boolean {
  if (type === "existing_group") {
    assertAdminClaim(body, "is_content_attested");
    return true;
  }
  if (body["is_content_attested"] !== undefined && body["is_content_attested"] !== false) {
    throw invalid("is_content_attested");
  }
  return false;
}

function parseSubmission(body: Body, ipHash: string): NewSubmission {
  const suggestionType = readSuggestionType(body);
  const kind = readKind(body, suggestionType);
  const category = readCategory(body);
  const groupName = requiredText(body["group_name"], NAME_BOUNDS);
  if (groupName === null) {
    throw invalid("group_name");
  }
  const description = readDescription(body, suggestionType);
  const isExisting = suggestionType === "existing_group";
  const inviteCode = isExisting ? readInviteCode(body, kind) : null;
  const isContentAttested = readAdminDeclaration(body, suggestionType);
  const contact = readContactChoice(body, { required: isExisting });

  return {
    kind,
    ...category,
    suggestionType,
    groupName,
    description,
    inviteCode,
    isContentAttested,
    ...contact,
    ipHash,
  };
}

async function assertInviteCodeIsNew(store: SuggestionStore, code: string): Promise<void> {
  if (await store.isInviteCodeListed(code)) {
    throw new ApiError("ALREADY_LISTED");
  }
  if (await store.isInviteCodePending(code)) {
    throw new ApiError("ALREADY_SUBMITTED");
  }
}

function assertInserted(outcome: InsertOutcome): void {
  switch (outcome) {
    case "inserted":
      return;
    case "duplicate_invite_code":
      throw new ApiError("ALREADY_SUBMITTED");
    case "rate_limited":
      throw new ApiError("RATE_LIMITED");
    case "unknown_category":
      throw invalid("category_id");
  }
}

export function createSubmitSuggestionHandler(
  store: SuggestionStore,
): (context: RequestContext) => Promise<EndpointResult> {
  return async ({ body, ipHash }) => {
    const submission = parseSubmission(body, ipHash);
    if (submission.inviteCode !== null) {
      await assertInviteCodeIsNew(store, submission.inviteCode);
    }

    assertInserted(await store.insertSubmission(submission));
    return { status: 201, body: { ok: true } };
  };
}
