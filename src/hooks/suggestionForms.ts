import { useMemo } from "react";
import { useGroups } from "@/hooks/groups";
import type { NamedCategory } from "@/utils/slugify";

export function useCategories(): NamedCategory[] {
  const groups = useGroups();
  const list = groups.status === "loading" || groups.status === "failed" ? null : groups.groups;

  return useMemo(() => {
    if (list === null) {
      return [];
    }
    const byId = new Map(list.map(({ categories }) => [categories.id, categories]));
    return [...byId.values()]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(({ id, name }) => ({ id, name }));
  }, [list]);
}
