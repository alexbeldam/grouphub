import {
  ADMIN_GROUP_STATUSES,
  GROUP_KINDS,
  type AdminGroup,
  type AdminGroupStatus,
  type GroupKind,
} from "@/types/domain";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === "string" && options.some((option) => option === value);
}

function isCategory(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["sort_order"] === "number"
  );
}

function isAdminGroup(value: unknown): value is AdminGroup {
  if (!isRecord(value)) {
    return false;
  }

  const description: unknown = value["description"];

  return (
    typeof value["id"] === "string" &&
    typeof value["category_id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["invite_code"] === "string" &&
    (description === null || typeof description === "string") &&
    typeof value["is_official"] === "boolean" &&
    typeof value["listed_at"] === "string" &&
    typeof value["created_at"] === "string" &&
    typeof value["updated_at"] === "string" &&
    isOneOf<AdminGroupStatus>(ADMIN_GROUP_STATUSES, value["status"]) &&
    isOneOf<GroupKind>(GROUP_KINDS, value["kind"]) &&
    isCategory(value["categories"])
  );
}

export function isAdminGroupList(value: unknown): value is AdminGroup[] {
  return Array.isArray(value) && value.every(isAdminGroup);
}
