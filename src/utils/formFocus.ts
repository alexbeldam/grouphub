import { get, type FieldErrors, type FieldValues } from "react-hook-form";

export interface FocusTarget {
  path: string;
  elementId: string;
}

export function focusFirstInvalid<T extends FieldValues>(
  order: readonly FocusTarget[],
  errors: FieldErrors<T>,
): void {
  const target = order.find(({ path }) => get(errors, path) !== undefined);
  if (target === undefined) {
    return;
  }
  document.getElementById(target.elementId)?.focus();
}

export function messageAt<T extends FieldValues>(
  errors: FieldErrors<T>,
  path: string,
): string | undefined {
  const error: unknown = get(errors, path);
  if (typeof error !== "object" || error === null || !("message" in error)) {
    return undefined;
  }
  return typeof error.message === "string" ? error.message : undefined;
}
