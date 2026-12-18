import {
  GROUP_KINDS,
  GROUP_STATUSES,
  type Category,
  type Group,
  type GroupKind,
  type GroupStatus,
} from "@/types/domain";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === "string" && options.some((option) => option === value);
}

function isCategory(value: unknown): value is Category {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["sort_order"] === "number"
  );
}

function isGroup(value: unknown): value is Group {
  if (!isRecord(value) || "invite_code" in value) {
    return false;
  }

  const status: unknown = value["status"];
  const kind: unknown = value["kind"];
  const description: unknown = value["description"];

  return (
    typeof value["id"] === "string" &&
    typeof value["category_id"] === "string" &&
    typeof value["name"] === "string" &&
    (description === null || typeof description === "string") &&
    typeof value["is_official"] === "boolean" &&
    typeof value["listed_at"] === "string" &&
    typeof value["created_at"] === "string" &&
    typeof value["updated_at"] === "string" &&
    isOneOf<GroupStatus>(GROUP_STATUSES, status) &&
    isOneOf<GroupKind>(GROUP_KINDS, kind) &&
    isCategory(value["categories"])
  );
}

export function isGroupList(value: unknown): value is Group[] {
  return Array.isArray(value) && value.every(isGroup);
}
