import { describe, expect, it } from "vitest";
import {
  EMPTY_FILTERS,
  createGroupFilter,
  hasActiveFilters,
  type GroupFilters,
} from "@/utils/filterGroups";
import { makeCategory, makeGroup } from "@/utils/testFactories";

const education = makeCategory({ id: "c-edu", name: "Educação" });
const sports = makeCategory({ id: "c-sports", name: "Esportes" });

const groups = [
  makeGroup({
    id: "calc",
    name: "Cálculo Diferencial",
    description: "Dúvidas de matemática",
    categories: education,
  }),
  makeGroup({
    id: "soccer",
    name: "Futebol",
    description: "Pelada de quinta",
    kind: "channel",
    is_official: true,
    categories: sports,
  }),
  makeGroup({
    id: "volley",
    name: "Vôlei",
    description: null,
    status: "full",
    categories: sports,
  }),
  makeGroup({
    id: "broken",
    name: "Xadrez",
    description: "Torneios",
    status: "link_broken",
    categories: sports,
  }),
];

function ids(query: string, filters: GroupFilters = EMPTY_FILTERS): string[] {
  return createGroupFilter(groups)(query, filters).map((group) => group.id);
}

describe("createGroupFilter search", () => {
  it("returns every group for an empty or blank query", () => {
    expect(ids("")).toHaveLength(4);
    expect(ids("   ")).toHaveLength(4);
  });

  it("ignores accents and case", () => {
    expect(ids("CALCULO")).toEqual(["calc"]);
    expect(ids("educacao")).toEqual(["calc"]);
  });

  it("tolerates a small typo", () => {
    expect(ids("matemtica")).toEqual(["calc"]);
  });

  it("matches on title, category name and description", () => {
    expect(ids("futebol")).toEqual(["soccer"]);
    expect(ids("esportes").sort()).toEqual(["broken", "soccer", "volley"]);
    expect(ids("pelada")).toEqual(["soccer"]);
  });

  it("matches two characters but ignores a single character", () => {
    expect(ids("fu")).toContain("soccer");
    expect(ids("f")).toHaveLength(4);
  });

  it("does not match unrelated words that only share a few letters", () => {
    const rides = makeGroup({
      id: "rides",
      name: "Caronas para o Campus",
      description: "Ofereça ou peça carona.",
      categories: makeCategory({ id: "c-rides", name: "Caronas e transporte" }),
    });
    const news = makeGroup({
      id: "news",
      name: "Avisos da Reitoria",
      description: "Comunicados oficiais, calendário acadêmico e recados importantes.",
      categories: makeCategory({ id: "c-news", name: "Notícias e canais" }),
    });
    const math = makeGroup({
      id: "math",
      name: "Matemática Discreta",
      description: "Listas e dúvidas.",
      categories: education,
    });
    const donations = makeGroup({
      id: "donations",
      name: "Doações Universitárias",
      description: "Doe e receba móveis, roupas, alimentos e materiais de estudo.",
      categories: makeCategory({ id: "c-don", name: "Doações e comunidade" }),
    });
    const filter = createGroupFilter([rides, news, math, donations]);

    expect(filter("carona", EMPTY_FILTERS).map((group) => group.id)).toEqual(["rides"]);
    expect(filter("matemtica", EMPTY_FILTERS).map((group) => group.id)).toEqual(["math"]);
  });

  it("returns nothing when nothing matches", () => {
    expect(ids("zzzzqq")).toEqual([]);
  });

  it("keeps each category sorted by the listing order, not by relevance", () => {
    const result = createGroupFilter(groups)("esportes", EMPTY_FILTERS).map((group) => group.id);

    expect(result[0]).toBe("soccer");
  });
});

describe("createGroupFilter filters", () => {
  it("filters by kind", () => {
    expect(ids("", { ...EMPTY_FILTERS, kind: "channel" })).toEqual(["soccer"]);
    expect(ids("", { ...EMPTY_FILTERS, kind: "group" })).toHaveLength(3);
  });

  it("filters by availability", () => {
    expect(ids("", { ...EMPTY_FILTERS, availability: "active" }).sort()).toEqual([
      "calc",
      "soccer",
    ]);
    expect(ids("", { ...EMPTY_FILTERS, availability: "full" })).toEqual(["volley"]);
    expect(ids("", { ...EMPTY_FILTERS, availability: "link_broken" })).toEqual(["broken"]);
  });

  it("filters by ownership", () => {
    expect(ids("", { ...EMPTY_FILTERS, ownership: "official" })).toEqual(["soccer"]);
    expect(ids("", { ...EMPTY_FILTERS, ownership: "community" })).toHaveLength(3);
  });

  it("combines filters with the query", () => {
    const filters: GroupFilters = { kind: "group", availability: "active", ownership: "community" };

    expect(ids("", filters)).toEqual(["calc"]);
    expect(ids("esportes", filters)).toEqual([]);
  });
});

describe("hasActiveFilters", () => {
  it("is false only for the empty filters", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, ownership: "official" })).toBe(true);
  });
});
