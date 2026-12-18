import type { Category, Group } from "@/types/domain";

export function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: "category-1",
    name: "Geral",
    sort_order: 1,
    ...overrides,
  };
}

export function makeGroup(overrides: Partial<Group> = {}): Group {
  return {
    id: "group-1",
    kind: "group",
    category_id: "category-1",
    name: "Grupo",
    description: null,
    status: "active",
    is_official: false,
    listed_at: "2026-01-01T00:00:00.000Z",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    categories: makeCategory(),
    ...overrides,
  };
}
