export const LISTING_KINDS = ["group", "channel"] as const;
export type ListingKind = (typeof LISTING_KINDS)[number];

export const GROUP_STATUSES = ["active", "full", "link_broken", "soft_deleted"] as const;
export type GroupStatus = (typeof GROUP_STATUSES)[number];

export const REPORT_REASONS = [
  "broken_link",
  "full",
  "not_full",
  "abusive",
  "admin_takedown",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const SUGGESTION_TYPES = ["existing_group", "group_idea"] as const;
export type SuggestionType = (typeof SUGGESTION_TYPES)[number];

export function isOneOf<const T extends readonly string[]>(
  options: T,
  value: unknown,
): value is T[number] {
  return typeof value === "string" && (options as readonly string[]).includes(value);
}
