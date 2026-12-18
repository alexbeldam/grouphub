import { describe, expect, it } from "vitest";
import {
  categoryActionErrorKey,
  categoryNameSchema,
  isCategoryInUse,
  moveAvailability,
} from "@/utils/adminCategories";

const unused = { id: "c1", name: "Livre", groupCount: 0, pendingSubmissionCount: 0 };

describe("isCategoryInUse", () => {
  it("is false when nothing references the category", () => {
    expect(isCategoryInUse(unused)).toBe(false);
  });

  it("is true for a group reference", () => {
    expect(isCategoryInUse({ ...unused, groupCount: 1 })).toBe(true);
  });

  it("is true for a pending submission reference", () => {
    expect(isCategoryInUse({ ...unused, pendingSubmissionCount: 1 })).toBe(true);
  });
});

describe("moveAvailability", () => {
  it("blocks up on the first and down on the last", () => {
    expect(moveAvailability(0, 3)).toEqual({ canMoveUp: false, canMoveDown: true });
    expect(moveAvailability(2, 3)).toEqual({ canMoveUp: true, canMoveDown: false });
    expect(moveAvailability(1, 3)).toEqual({ canMoveUp: true, canMoveDown: true });
  });

  it("blocks both for a single category", () => {
    expect(moveAvailability(0, 1)).toEqual({ canMoveUp: false, canMoveDown: false });
  });
});

describe("categoryActionErrorKey", () => {
  it.each([
    ["CATEGORY_EXISTS", "errors.categoryExists"],
    ["CATEGORY_IN_USE", "errors.categoryInUse"],
    ["NETWORK", "errors.network"],
    ["NOT_FOUND", "admin.categories.actionFailed"],
    ["INTERNAL_ERROR", "admin.categories.actionFailed"],
    ["SOMETHING_NEW", "admin.categories.actionFailed"],
  ])("maps %s to %s", (code, key) => {
    expect(categoryActionErrorKey(code)).toBe(key);
  });
});

describe("categoryNameSchema", () => {
  it("accepts a trimmed name from 2 to 50 characters", () => {
    expect(categoryNameSchema.safeParse({ name: "  Ab  " }).success).toBe(true);
    expect(categoryNameSchema.safeParse({ name: "a".repeat(50) }).success).toBe(true);
  });

  it("rejects names that are too short or too long", () => {
    expect(categoryNameSchema.safeParse({ name: " a " }).success).toBe(false);
    expect(categoryNameSchema.safeParse({ name: "a".repeat(51) }).success).toBe(false);
  });
});
