import { isGroupList } from "@/utils/isGroupList";
import { supabase } from "@/services/supabase";
import type { Group } from "@/types/domain";

export const GROUPS_QUERY_KEY = ["groups"] as const;

const GROUPS_ROW_LIMIT = 1000;

const GROUPS_SELECT = [
  "id",
  "kind",
  "category_id",
  "name",
  "description",
  "status",
  "is_official",
  "listed_at",
  "created_at",
  "updated_at",
  "categories(id, name, sort_order)",
].join(", ");

export async function fetchGroups(): Promise<Group[]> {
  const { data, error } = await supabase
    .from("groups")
    .select(GROUPS_SELECT)
    .limit(GROUPS_ROW_LIMIT)
    .retry(false);

  if (error) {
    throw error;
  }

  if (!isGroupList(data)) {
    throw new Error("Unexpected groups payload");
  }

  return data;
}
