import "@testing-library/jest-dom/vitest";
import * as axeMatchers from "vitest-axe/matchers";
import "vitest-axe/extend-expect";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, vi } from "vitest";

expect.extend(axeMatchers);

// jsdom lacks these browser APIs, which cmdk calls while mounting and navigating.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub;
Element.prototype.scrollIntoView = () => {};

// jsdom does not implement canvas and warns on every axe color-contrast probe.
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
});
