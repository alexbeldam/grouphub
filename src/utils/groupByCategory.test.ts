import { describe, expect, it } from "vitest";
import { groupByCategory } from "@/utils/groupByCategory";
import { makeCategory, makeGroup } from "@/utils/testFactories";

describe("groupByCategory", () => {
  it("orders categories by sort_order, then by name", () => {
    const second = makeCategory({ id: "c2", name: "Beta", sort_order: 2 });
    const firstB = makeCategory({ id: "c1b", name: "Zeta", sort_order: 1 });
    const firstA = makeCategory({ id: "c1a", name: "Álamo", sort_order: 1 });

    const result = groupByCategory([
      makeGroup({ id: "g1", categories: second, category_id: second.id }),
      makeGroup({ id: "g2", categories: firstB, category_id: firstB.id }),
      makeGroup({ id: "g3", categories: firstA, category_id: firstA.id }),
    ]);

    expect(result.map((entry) => entry.category.name)).toEqual(["Álamo", "Zeta", "Beta"]);
  });

  it("sorts the groups of each category with the listing comparator", () => {
    const category = makeCategory();

    const result = groupByCategory([
      makeGroup({ id: "g1", name: "Comum", categories: category }),
      makeGroup({ id: "g2", name: "Oficial", is_official: true, categories: category }),
    ]);

    expect(result[0]?.groups.map((group) => group.name)).toEqual(["Oficial", "Comum"]);
  });

  it("returns an empty list when there are no groups", () => {
    expect(groupByCategory([])).toEqual([]);
  });
});
