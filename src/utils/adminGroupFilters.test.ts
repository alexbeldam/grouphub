import { describe, expect, it } from "vitest";
import { EMPTY_ADMIN_FILTERS, filterAdminGroups } from "@/utils/adminGroupFilters";
import { makeAdminGroup } from "@/utils/testFactories";

const GROUPS = [
  makeAdminGroup({ id: "1", name: "Calculo Um", status: "active" }),
  makeAdminGroup({ id: "2", name: "Fisica Basica", status: "full", is_official: true }),
  makeAdminGroup({ id: "3", name: "Canal da Reitoria", kind: "channel", status: "link_broken" }),
  makeAdminGroup({ id: "4", name: "Grupo Removido", status: "soft_deleted" }),
];

function ids(query: string, filters = EMPTY_ADMIN_FILTERS) {
  return filterAdminGroups(GROUPS, query, filters)
    .map(({ id }) => id)
    .sort();
}

describe("filterAdminGroups", () => {
  it("keeps every status, soft deleted included, when nothing narrows", () => {
    expect(ids("")).toEqual(["1", "2", "3", "4"]);
  });

  it("narrows by status", () => {
    expect(ids("", { ...EMPTY_ADMIN_FILTERS, status: "soft_deleted" })).toEqual(["4"]);
    expect(ids("", { ...EMPTY_ADMIN_FILTERS, status: "full" })).toEqual(["2"]);
  });

  it("narrows by kind and ownership", () => {
    expect(ids("", { ...EMPTY_ADMIN_FILTERS, kind: "channel" })).toEqual(["3"]);
    expect(ids("", { ...EMPTY_ADMIN_FILTERS, official: true })).toEqual(["2"]);
  });

  it("searches names ignoring case and accents", () => {
    expect(ids("fÍsica")).toEqual(["2"]);
  });

  it("combines search and filters", () => {
    expect(ids("grupo", { ...EMPTY_ADMIN_FILTERS, status: "active" })).toEqual([]);
  });
});
