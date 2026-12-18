import type { AxeMatchers } from "vitest-axe/matchers";

declare module "vitest" {
  interface Assertion<T> extends AxeMatchers {
    readonly axeSubject?: T;
  }
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
