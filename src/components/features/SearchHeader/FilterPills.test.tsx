import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FilterPills } from "@/components/features/SearchHeader/FilterPills";
import "@/i18n";

const scrollBy = vi.fn();

interface ScrollMetrics {
  scrollWidth: number;
  clientWidth: number;
  scrollLeft: number;
}

function renderPills(disabled = false) {
  render(
    <FilterPills
      filters={{ kind: null, availability: null, ownership: null }}
      onToggleKind={vi.fn()}
      onToggleAvailability={vi.fn()}
      onToggleOwnership={vi.fn()}
      onReset={vi.fn()}
      isFiltering={false}
      disabled={disabled}
    />,
  );

  const scroller = screen.getByRole("group", { name: "Tipo" }).parentElement;
  if (!scroller) {
    throw new Error("scroller not found");
  }
  scroller.scrollBy = scrollBy;
  return scroller;
}

function setMetrics(scroller: HTMLElement, metrics: ScrollMetrics) {
  Object.defineProperty(scroller, "scrollWidth", {
    value: metrics.scrollWidth,
    configurable: true,
  });
  Object.defineProperty(scroller, "clientWidth", {
    value: metrics.clientWidth,
    configurable: true,
  });
  Object.defineProperty(scroller, "scrollLeft", {
    value: metrics.scrollLeft,
    configurable: true,
  });
  fireEvent.scroll(scroller);
}

const START_NAME = "Rolar filtros para a esquerda";
const END_NAME = "Rolar filtros para a direita";

const queryControl = (label: string) => screen.queryByLabelText(label);
const getControl = (label: string) => screen.getByLabelText(label);

describe("FilterPills scroll feedback", () => {
  beforeEach(() => {
    scrollBy.mockReset();
  });

  it("re-measures when the bar or its pills change size without any scroll", () => {
    const resizeCallbacks: ResizeObserverCallback[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          resizeCallbacks.push(callback);
        }
        observe = vi.fn();
        disconnect = vi.fn();
        unobserve = vi.fn();
      },
    );
    const scroller = renderPills();
    Object.defineProperty(scroller, "scrollWidth", { value: 600, configurable: true });
    Object.defineProperty(scroller, "clientWidth", { value: 300, configurable: true });

    act(() => resizeCallbacks.forEach((callback) => callback([], {} as ResizeObserver)));

    expect(queryControl(END_NAME)).toBeInTheDocument();

    Object.defineProperty(scroller, "scrollWidth", { value: 300, configurable: true });
    act(() => resizeCallbacks.forEach((callback) => callback([], {} as ResizeObserver)));

    expect(queryControl(END_NAME)).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("snaps the bar to pill boundaries so a cut pill rests half visible", () => {
    const scroller = renderPills();

    expect(scroller).toHaveClass("snap-x", "snap-mandatory");
    screen.getAllByRole("button", { pressed: false }).forEach((pill) => {
      expect(pill.parentElement).toHaveClass("snap-start");
    });
  });

  it("shows no scroll controls when every pill fits", () => {
    const scroller = renderPills();

    setMetrics(scroller, { scrollWidth: 300, clientWidth: 300, scrollLeft: 0 });

    expect(queryControl(START_NAME)).not.toBeInTheDocument();
    expect(queryControl(END_NAME)).not.toBeInTheDocument();
  });

  it("offers only the forward control at the start of an overflowing bar", () => {
    const scroller = renderPills();

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 0 });

    expect(queryControl(START_NAME)).not.toBeInTheDocument();
    expect(queryControl(END_NAME)).toBeInTheDocument();
  });

  it("offers both controls in the middle and only the backward one at the end", () => {
    const scroller = renderPills();

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 120 });

    expect(queryControl(START_NAME)).toBeInTheDocument();
    expect(queryControl(END_NAME)).toBeInTheDocument();

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 300 });

    expect(queryControl(START_NAME)).toBeInTheDocument();
    expect(queryControl(END_NAME)).not.toBeInTheDocument();
  });

  it("reveals the controls only on hover or focus so touch screens keep the peeking pill clear", () => {
    const scroller = renderPills();

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 120 });

    [START_NAME, END_NAME].forEach((name) => {
      expect(getControl(name)).toHaveClass(
        "opacity-0",
        "pointer-events-none",
        "group-hover/bar:opacity-100",
        "group-hover/bar:pointer-events-auto",
        "group-has-focus-visible/bar:opacity-100",
        "group-has-focus-visible/bar:pointer-events-auto",
      );
    });
  });

  it("keeps the 32px disc but extends its hit area to 44px", () => {
    const scroller = renderPills();

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 120 });

    [START_NAME, END_NAME].forEach((name) => {
      expect(getControl(name)).toHaveClass("size-8", "before:absolute", "before:-inset-1.5");
    });
  });

  it("flags which edges have hidden content so the matching side fades", () => {
    const scroller = renderPills();
    const wrapper = scroller.parentElement;

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 0 });

    expect(wrapper).toHaveAttribute("data-start", "false");
    expect(wrapper).toHaveAttribute("data-end", "true");

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 120 });

    expect(wrapper).toHaveAttribute("data-start", "true");
    expect(wrapper).toHaveAttribute("data-end", "true");
  });

  it("bleeds the bar to the start edge while aligning its content to the page margin", () => {
    const scroller = renderPills();

    expect(scroller).toHaveClass(
      "-ml-4",
      "pl-4",
      "scroll-pl-4",
      "md:-ml-6",
      "md:pl-6",
      "md:scroll-pl-6",
    );
  });

  it("scrolls the bar by a step in the pressed direction", async () => {
    const user = userEvent.setup();
    const scroller = renderPills();
    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 120 });

    await user.click(getControl(END_NAME));
    await user.click(getControl(START_NAME));

    expect(scrollBy).toHaveBeenNthCalledWith(1, { left: 200 });
    expect(scrollBy).toHaveBeenNthCalledWith(2, { left: -200 });
  });

  it("keeps the controls out of the tab order since every pill is reachable by keyboard", () => {
    const scroller = renderPills();

    setMetrics(scroller, { scrollWidth: 600, clientWidth: 300, scrollLeft: 120 });

    expect(getControl(START_NAME)).toHaveAttribute("tabindex", "-1");
    expect(getControl(END_NAME)).toHaveAttribute("tabindex", "-1");
  });
});

describe("FilterPills focus ring", () => {
  it("keeps the focus ring visible on every pill and on reset", () => {
    render(
      <FilterPills
        filters={{ kind: null, availability: null, ownership: null }}
        onToggleKind={vi.fn()}
        onToggleAvailability={vi.fn()}
        onToggleOwnership={vi.fn()}
        onReset={vi.fn()}
        isFiltering
        disabled={false}
      />,
    );

    const controls = screen.getAllByRole("button", { hidden: false });

    expect(controls.length).toBeGreaterThan(7);
    for (const control of controls) {
      expect(control).toHaveClass("focus-visible:outline-2");
      expect(control).not.toHaveClass("outline-none");
      expect(control).not.toHaveClass("outline-hidden");
    }
  });
});

describe("FilterPills legend", () => {
  it("ends the bar with the legend button outside the scroller", () => {
    const scroller = renderPills();

    const legend = screen.getByRole("button", { name: "Legenda dos selos" });
    const focusable = screen.getAllByRole("button");

    expect(focusable.at(-1)).toBe(legend);
    expect(scroller).not.toContainElement(legend);
    expect(legend).toHaveClass("size-11");
  });

  it("hides the legend while the directory is loading, failed or empty", () => {
    renderPills(true);

    expect(screen.queryByRole("button", { name: "Legenda dos selos" })).not.toBeInTheDocument();
  });
});
