import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDirectoryFilters } from "@/hooks/directoryFilters";
import { EMPTY_FILTERS } from "@/utils/filterGroups";

describe("useDirectoryFilters", () => {
  it("starts with no query and no filters", () => {
    const { result } = renderHook(() => useDirectoryFilters());

    expect(result.current.query).toBe("");
    expect(result.current.filters).toEqual(EMPTY_FILTERS);
    expect(result.current.isFiltering).toBe(false);
  });

  it("reports filtering once a query is typed", () => {
    const { result } = renderHook(() => useDirectoryFilters());

    act(() => result.current.setQuery("calculo"));

    expect(result.current.isFiltering).toBe(true);
  });

  it("does not treat a single character or blanks as filtering", () => {
    const { result } = renderHook(() => useDirectoryFilters());

    act(() => result.current.setQuery("e"));
    expect(result.current.isFiltering).toBe(false);

    act(() => result.current.setQuery("  e  "));
    expect(result.current.isFiltering).toBe(false);

    act(() => result.current.setQuery("ca"));
    expect(result.current.isFiltering).toBe(true);
  });

  it("selects one option per pill group and toggles it off when pressed again", () => {
    const { result } = renderHook(() => useDirectoryFilters());

    act(() => result.current.toggleAvailability("active"));
    act(() => result.current.toggleAvailability("link_broken"));
    expect(result.current.filters.availability).toBe("link_broken");

    act(() => result.current.toggleAvailability("link_broken"));
    expect(result.current.filters.availability).toBeNull();
    expect(result.current.isFiltering).toBe(false);
  });

  it("clears Full when Channels is chosen", () => {
    const { result } = renderHook(() => useDirectoryFilters());

    act(() => result.current.toggleAvailability("full"));
    act(() => result.current.toggleKind("channel"));

    expect(result.current.filters).toEqual({
      kind: "channel",
      availability: null,
      ownership: null,
    });
  });

  it("keeps other availability choices when Channels is chosen", () => {
    const { result } = renderHook(() => useDirectoryFilters());

    act(() => result.current.toggleAvailability("active"));
    act(() => result.current.toggleKind("channel"));

    expect(result.current.filters.availability).toBe("active");
  });

  it("restores the defaults on reset", () => {
    const { result } = renderHook(() => useDirectoryFilters());

    act(() => result.current.setQuery("calculo"));
    act(() => result.current.toggleKind("group"));
    act(() => result.current.toggleOwnership("official"));
    act(() => result.current.reset());

    expect(result.current.query).toBe("");
    expect(result.current.filters).toEqual(EMPTY_FILTERS);
    expect(result.current.isFiltering).toBe(false);
  });
});
