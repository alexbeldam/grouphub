import type { Database } from "@/types/database";

export const GROUP_STATUSES = ["active", "full", "link_broken"] as const;
export const GROUP_KINDS = ["group", "channel"] as const;

export type GroupStatus = (typeof GROUP_STATUSES)[number];
export type GroupKind = (typeof GROUP_KINDS)[number];

type GroupRow = Database["public"]["Tables"]["groups"]["Row"];
type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

export type Category = Pick<CategoryRow, "id" | "name" | "sort_order">;

export interface Group extends Omit<GroupRow, "invite_code" | "status" | "kind"> {
  status: GroupStatus;
  kind: GroupKind;
  categories: Category;
}
