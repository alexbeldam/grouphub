import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";

const EDGE_TOLERANCE_PX = 1;

interface ScrollEdges {
  canScrollStart: boolean;
  canScrollEnd: boolean;
}

const NO_EDGES: ScrollEdges = { canScrollStart: false, canScrollEnd: false };

export function useScrollEdges(
  ref: RefObject<HTMLElement | null>,
  contentKey: string,
): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>(NO_EDGES);

  const measure = useCallback(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const next: ScrollEdges = {
      canScrollStart: element.scrollLeft > EDGE_TOLERANCE_PX,
      canScrollEnd:
        element.scrollLeft + element.clientWidth < element.scrollWidth - EDGE_TOLERANCE_PX,
    };
    setEdges((previous) =>
      previous.canScrollStart === next.canScrollStart && previous.canScrollEnd === next.canScrollEnd
        ? previous
        : next,
    );
  }, [ref]);

  useLayoutEffect(measure, [measure, contentKey]);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    element.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resizeObserver?.observe(element);
    Array.from(element.children).forEach((child) => resizeObserver?.observe(child));

    return () => {
      element.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      resizeObserver?.disconnect();
    };
  }, [ref, measure, contentKey]);

  return edges;
}
