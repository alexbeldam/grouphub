import { expect } from "vitest";

export function expectRingOnVisibleShape(control: HTMLElement): void {
  expect(control).toHaveClass("focus-visible:outline-0");
  expect(control).not.toHaveClass("focus-visible:outline-2");

  const ringTargets = control.querySelectorAll("[class*='group-focus-visible/ring:outline-2']");

  expect(ringTargets).toHaveLength(1);
  expect(ringTargets[0]).toHaveClass("group-focus-visible/ring:outline-ring");
}
