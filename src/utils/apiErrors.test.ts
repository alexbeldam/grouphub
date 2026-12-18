import { describe, expect, it } from "vitest";
import ptBR from "@/locales/pt-BR.json";
import { ERROR_CODES } from "../../supabase/functions/_shared/error-codes.ts";
import { errorKeyFor, FORM_ERROR_KEYS } from "./apiErrors";

function resolve(key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => {
    return typeof node === "object" && node !== null
      ? (node as Record<string, unknown>)[part]
      : undefined;
  }, ptBR);
}

describe("errorKeyFor", () => {
  it.each([...ERROR_CODES, "NETWORK"])("maps %s to an existing pt-BR string", (code) => {
    expect(typeof resolve(errorKeyFor(code))).toBe("string");
  });

  it("gives every code its own key", () => {
    const keys = [...ERROR_CODES, "NETWORK"].map(errorKeyFor);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("maps CATEGORY_IN_USE to its own key", () => {
    expect(errorKeyFor("CATEGORY_IN_USE")).toBe("errors.categoryInUse");
  });

  it("maps the Brazilian number codes to their own keys", () => {
    expect(errorKeyFor("LANDLINE_NUMBER")).toBe("errors.landlineNumber");
    expect(errorKeyFor("MISSING_NINTH_DIGIT")).toBe("errors.missingNinthDigit");
  });

  it("falls back to the generic message for unknown codes", () => {
    expect(errorKeyFor("SOMETHING_NEW")).toBe("errors.generic");
    expect(errorKeyFor(undefined)).toBe("errors.generic");
    expect(typeof resolve("errors.generic")).toBe("string");
  });

  it("exposes the form summary key", () => {
    expect(typeof resolve(FORM_ERROR_KEYS.summary)).toBe("string");
  });
});
