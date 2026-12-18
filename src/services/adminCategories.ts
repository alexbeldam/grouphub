import { getAdminClient } from "@/services/adminSupabase";
import { AdminActionError, failureFor } from "@/services/adminGroups";
import type { AdminCategory } from "@/types/domain";

export type MoveDirection = "up" | "down";

const FOREIGN_KEY_VIOLATION = "23503";

export async function fetchAdminCategoryList(): Promise<AdminCategory[]> {
  const client = getAdminClient();
  const [categories, usage] = await Promise.all([
    client.from("categories").select("id, name, sort_order").order("sort_order").order("name"),
    client.from("category_usage").select("category_id, group_count, pending_submission_count"),
  ]);

  if (categories.error) {
    throw failureFor(categories.error);
  }

  if (usage.error) {
    throw failureFor(usage.error);
  }

  const usageById = new Map(usage.data.map((row) => [row.category_id, row]));

  return categories.data.map(({ id, name }) => {
    const counts = usageById.get(id);
    return {
      id,
      name,
      groupCount: counts?.group_count ?? 0,
      pendingSubmissionCount: counts?.pending_submission_count ?? 0,
    };
  });
}

export async function renameCategory(categoryId: string, newName: string): Promise<void> {
  const { error } = await getAdminClient().rpc("rename_category", {
    category_id: categoryId,
    new_name: newName,
  });

  if (error) {
    throw failureFor(error);
  }
}

export async function moveCategory(categoryId: string, direction: MoveDirection): Promise<void> {
  const { error } = await getAdminClient().rpc("move_category", {
    category_id: categoryId,
    direction,
  });

  if (error) {
    throw failureFor(error);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const { error, count } = await getAdminClient()
    .from("categories")
    .delete({ count: "exact" })
    .eq("id", categoryId);

  if (error?.code === FOREIGN_KEY_VIOLATION) {
    throw new AdminActionError("CATEGORY_IN_USE");
  }

  if (error) {
    throw failureFor(error);
  }

  if (count === 0) {
    throw new AdminActionError("NOT_FOUND");
  }
}
