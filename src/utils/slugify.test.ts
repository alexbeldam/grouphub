import { describe, expect, it } from "vitest";
import { findCategoryBySlug, slugify } from "./slugify";

describe("slugify", () => {
  it.each([
    ["Cálculo 1", "calculo-1"],
    ["  Engenharia   Química ", "engenharia-quimica"],
    ["--Física & Óptica--", "fisica-optica"],
    ["Ação!!!", "acao"],
    ["***", ""],
  ])("turns %j into %j", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });
});

describe("findCategoryBySlug", () => {
  const categories = [
    { id: "1", name: "Cálculo 1" },
    { id: "2", name: "Física" },
  ];

  it("matches ignoring accents, case and punctuation", () => {
    expect(findCategoryBySlug(categories, "calculo-1")?.id).toBe("1");
    expect(findCategoryBySlug(categories, "FISICA")?.id).toBe("2");
  });

  it("returns undefined for a new name", () => {
    expect(findCategoryBySlug(categories, "Química")).toBeUndefined();
  });

  it("returns undefined when the name has no slug characters", () => {
    expect(findCategoryBySlug(categories, "***")).toBeUndefined();
  });
});
