import { compareGroups } from "@/utils/compareGroups";
import { DEFAULT_LOCALE } from "@/i18n";
import type { Category, Group } from "@/types/domain";

export interface CategoryGroups {
  category: Category;
  groups: Group[];
}

function compareCategories(a: Category, b: Category): number {
  if (a.sort_order !== b.sort_order) {
    return a.sort_order - b.sort_order;
  }

  return a.name.localeCompare(b.name, DEFAULT_LOCALE);
}

export function groupByCategory(groups: Group[]): CategoryGroups[] {
  const byCategoryId = new Map<string, CategoryGroups>();

  for (const group of groups) {
    const entry = byCategoryId.get(group.categories.id);

    if (entry) {
      entry.groups.push(group);
      continue;
    }

    byCategoryId.set(group.categories.id, {
      category: group.categories,
      groups: [group],
    });
  }

  return [...byCategoryId.values()]
    .map(({ category, groups: members }) => ({
      category,
      groups: [...members].sort(compareGroups),
    }))
    .sort((a, b) => compareCategories(a.category, b.category));
}
