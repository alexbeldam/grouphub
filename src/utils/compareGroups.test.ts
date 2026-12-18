import { describe, expect, it } from "vitest";
import { compareGroups } from "@/utils/compareGroups";
import { makeGroup } from "@/utils/testFactories";

const names = (groups: ReturnType<typeof makeGroup>[]) => groups.map((group) => group.name);

describe("compareGroups", () => {
  it("puts official groups first", () => {
    const sorted = [
      makeGroup({ name: "Comum", listed_at: "2026-12-01T00:00:00.000Z" }),
      makeGroup({ name: "Oficial", is_official: true, listed_at: "2026-01-01T00:00:00.000Z" }),
    ].sort(compareGroups);

    expect(names(sorted)).toEqual(["Oficial", "Comum"]);
  });

  it("orders by listed_at descending within the same ownership", () => {
    const sorted = [
      makeGroup({ name: "Antigo", listed_at: "2026-01-01T00:00:00.000Z" }),
      makeGroup({ name: "Recente", listed_at: "2026-06-01T00:00:00.000Z" }),
    ].sort(compareGroups);

    expect(names(sorted)).toEqual(["Recente", "Antigo"]);
  });

  it("breaks listed_at ties alphabetically with pt-BR collation", () => {
    const sameInstant = "2026-06-01T00:00:00.000Z";
    const sorted = [
      makeGroup({ name: "Cálculo", listed_at: sameInstant }),
      makeGroup({ name: "Biologia", listed_at: sameInstant }),
      makeGroup({ name: "Álgebra", listed_at: sameInstant }),
    ].sort(compareGroups);

    expect(names(sorted)).toEqual(["Álgebra", "Biologia", "Cálculo"]);
  });

  it("orders official groups by recency before name", () => {
    const sorted = [
      makeGroup({
        name: "A oficial antiga",
        is_official: true,
        listed_at: "2026-01-01T00:00:00.000Z",
      }),
      makeGroup({
        name: "Z oficial nova",
        is_official: true,
        listed_at: "2026-06-01T00:00:00.000Z",
      }),
    ].sort(compareGroups);

    expect(names(sorted)).toEqual(["Z oficial nova", "A oficial antiga"]);
  });
});
