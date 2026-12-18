import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useAccordionState } from "@/hooks/accordion";

describe("useAccordionState", () => {
  it("starts with every category collapsed", () => {
    const { result } = renderHook(() => useAccordionState(["a", "b"]));

    expect(result.current.openIds).toEqual([]);
    expect(result.current.allOpen).toBe(false);
  });

  it("opens every visible category and then collapses them all", () => {
    const { result } = renderHook(() => useAccordionState(["a", "b"]));

    act(() => result.current.toggleAll());
    expect(result.current.openIds).toEqual(["a", "b"]);
    expect(result.current.allOpen).toBe(true);

    act(() => result.current.toggleAll());
    expect(result.current.openIds).toEqual([]);
    expect(result.current.allOpen).toBe(false);
  });

  it("reports all open once the last category is opened by hand", () => {
    const { result } = renderHook(() => useAccordionState(["a", "b"]));

    act(() => result.current.setOpenIds(["a"]));
    expect(result.current.allOpen).toBe(false);

    act(() => result.current.setOpenIds(["a", "b"]));
    expect(result.current.allOpen).toBe(true);
  });

  it("ignores open ids that are no longer visible", () => {
    const { result, rerender } = renderHook(({ ids }) => useAccordionState(ids), {
      initialProps: { ids: ["a", "b"] },
    });

    act(() => result.current.setOpenIds(["a", "b"]));
    rerender({ ids: ["b"] });

    expect(result.current.openIds).toEqual(["b"]);
    expect(result.current.allOpen).toBe(true);
  });

  it("is never all open when nothing is visible", () => {
    const { result } = renderHook(() => useAccordionState([]));

    expect(result.current.allOpen).toBe(false);
  });

  describe("sync", () => {
    type Props = { ids: string[]; key: string; open: boolean };
    const setup = (initial: Props) =>
      renderHook(({ ids, key, open }: Props) => useAccordionState(ids, { key, open }), {
        initialProps: initial,
      });

    it("opens every visible category when the sync key changes to an open state", () => {
      const { result, rerender } = setup({ ids: ["a", "b"], key: "off", open: false });

      rerender({ ids: ["a"], key: "query", open: true });

      expect(result.current.openIds).toEqual(["a"]);
    });

    it("keeps manual toggles until the key changes again", () => {
      const { result, rerender } = setup({ ids: ["a", "b"], key: "query", open: true });
      rerender({ ids: ["a", "b"], key: "query", open: true });

      act(() => result.current.setOpenIds(["a"]));
      rerender({ ids: ["a", "b"], key: "query", open: true });
      expect(result.current.openIds).toEqual(["a"]);

      rerender({ ids: ["a", "b"], key: "query2", open: true });
      expect(result.current.openIds).toEqual(["a", "b"]);
    });

    it("collapses everything when the key changes to a closed state", () => {
      const { result, rerender } = setup({ ids: ["a", "b"], key: "query", open: true });
      rerender({ ids: ["a", "b"], key: "query2", open: true });

      rerender({ ids: ["a", "b"], key: "off", open: false });

      expect(result.current.openIds).toEqual([]);
    });

    it("does not reopen when only the visible ids change", () => {
      const { result, rerender } = setup({ ids: ["a", "b"], key: "query", open: true });
      act(() => result.current.setOpenIds([]));

      rerender({ ids: ["a", "b", "c"], key: "query", open: true });

      expect(result.current.openIds).toEqual([]);
    });
  });
});
