import { z } from "zod";
import type { AdminCategory } from "@/types/domain";
import { CATEGORY_NAME_BOUNDS } from "../../supabase/functions/_shared/validation.ts";

const ACTION_FAILED_KEY = "admin.categories.actionFailed";

const SPECIFIC_ERROR_KEYS: Record<string, string> = {
  CATEGORY_EXISTS: "errors.categoryExists",
  CATEGORY_IN_USE: "errors.categoryInUse",
  NETWORK: "errors.network",
};

export interface MoveAvailability {
  canMoveUp: boolean;
  canMoveDown: boolean;
}

export interface CategoryNameValues {
  name: string;
}

export const categoryNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(CATEGORY_NAME_BOUNDS.min, "admin.categories.rename.invalid")
    .max(CATEGORY_NAME_BOUNDS.max, "admin.categories.rename.invalid"),
});

export function isCategoryInUse(category: AdminCategory): boolean {
  return category.groupCount > 0 || category.pendingSubmissionCount > 0;
}

export function moveAvailability(index: number, total: number): MoveAvailability {
  return { canMoveUp: index > 0, canMoveDown: index < total - 1 };
}

export function categoryActionErrorKey(code: unknown): string {
  return typeof code === "string"
    ? (SPECIFIC_ERROR_KEYS[code] ?? ACTION_FAILED_KEY)
    : ACTION_FAILED_KEY;
}
