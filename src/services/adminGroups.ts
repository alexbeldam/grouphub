import { getAdminClient } from "@/services/adminSupabase";
import { AdminSessionExpiredError, isUnauthorized } from "@/services/adminCounts";
import type {
  AdminCategoryRow,
  AdminGroup,
  AdminGroupRow,
  AdminGroupStatus,
  CategoryChoice,
  GroupKind,
} from "@/types/domain";
import type { NamedCategory } from "@/utils/slugify";
import { isAdminGroupList } from "@/utils/isAdminGroupList";
import { isOneOf } from "../../supabase/functions/_shared/domain.ts";
import { ERROR_CODES, type ErrorCode } from "../../supabase/functions/_shared/error-codes.ts";

export const ADMIN_GROUPS_QUERY_KEY = ["admin", "groups"] as const;
export const ADMIN_CATEGORIES_QUERY_KEY = ["admin", "categories"] as const;
export const ADMIN_CATEGORY_LIST_QUERY_KEY = [...ADMIN_CATEGORIES_QUERY_KEY, "list"] as const;

const GROUPS_ROW_LIMIT = 1000;
const CHECK_VIOLATION = "23514";
const NETWORK_FAILURE = /failed to fetch|network|load failed/i;

const ADMIN_GROUPS_SELECT = "*, categories(id, name, sort_order)";

export type AdminActionCode = ErrorCode | "NETWORK";

export class AdminActionError extends Error {
  readonly code: AdminActionCode;

  constructor(code: AdminActionCode) {
    super(code);
    this.code = code;
  }
}

export interface AdminGroupInput {
  kind: GroupKind;
  name: string;
  description: string | null;
  inviteCode: string;
  isOfficial: boolean;
  status: AdminGroupStatus;
  category: CategoryChoice;
}

export interface ExportSnapshot {
  categories: AdminCategoryRow[];
  groups: AdminGroupRow[];
}

interface Failure {
  message: string;
  code?: string;
}

export function failureFor(failure: Failure): Error {
  if (isUnauthorized(failure)) {
    return new AdminSessionExpiredError();
  }

  if (isOneOf(ERROR_CODES, failure.message)) {
    return new AdminActionError(failure.message);
  }

  if (failure.code === CHECK_VIOLATION) {
    return new AdminActionError("INVALID_PAYLOAD");
  }

  if (NETWORK_FAILURE.test(failure.message)) {
    return new AdminActionError("NETWORK");
  }

  return new AdminActionError("INTERNAL_ERROR");
}

function categoryArgs(choice: CategoryChoice) {
  if (choice.kind === "existing") {
    return { target_category_id: choice.categoryId, new_category_name: undefined };
  }

  return { target_category_id: undefined, new_category_name: choice.name };
}

function writableArgs(input: AdminGroupInput) {
  return {
    group_name: input.name,
    group_description: input.description ?? undefined,
    code: input.inviteCode,
    official: input.isOfficial,
    group_status: input.status,
    ...categoryArgs(input.category),
  };
}

export async function createGroup(input: AdminGroupInput): Promise<string> {
  const { data, error } = await getAdminClient().rpc("create_group", {
    group_kind: input.kind,
    ...writableArgs(input),
  });

  if (error) {
    throw failureFor(error);
  }

  return data;
}

export async function updateGroup(groupId: string, input: AdminGroupInput): Promise<void> {
  const { error } = await getAdminClient().rpc("update_group", {
    group_id: groupId,
    ...writableArgs(input),
  });

  if (error) {
    throw failureFor(error);
  }
}

export async function fetchAdminGroups(): Promise<AdminGroup[]> {
  const { data, error } = await getAdminClient()
    .from("groups")
    .select(ADMIN_GROUPS_SELECT)
    .limit(GROUPS_ROW_LIMIT);

  if (error) {
    throw failureFor(error);
  }

  if (!isAdminGroupList(data)) {
    throw new AdminActionError("INTERNAL_ERROR");
  }

  return data;
}

export async function fetchExportSnapshot(): Promise<ExportSnapshot> {
  const client = getAdminClient();
  const [categories, groups] = await Promise.all([
    client.from("categories").select("*"),
    client.from("groups").select("*"),
  ]);

  if (categories.error) {
    throw failureFor(categories.error);
  }

  if (groups.error) {
    throw failureFor(groups.error);
  }

  return { categories: categories.data, groups: groups.data };
}

export async function fetchAdminCategories(): Promise<NamedCategory[]> {
  const { data, error } = await getAdminClient()
    .from("categories")
    .select("id, name, sort_order")
    .order("sort_order");

  if (error) {
    throw failureFor(error);
  }

  return data.map(({ id, name }) => ({ id, name }));
}
