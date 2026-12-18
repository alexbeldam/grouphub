import { describe, expect, it } from "vitest";
import { classifyInsertFailure, StoreError } from "./postgres-errors.ts";

describe("classifyInsertFailure", () => {
  it("recognises the rate limit trigger by its message", () => {
    expect(classifyInsertFailure({ code: "P0001", message: "RATE_LIMITED" })).toBe("rate_limited");
  });

  it("recognises unique violations", () => {
    expect(classifyInsertFailure({ code: "23505", message: "duplicate key value" })).toBe(
      "unique_violation",
    );
  });

  it("recognises foreign key violations", () => {
    expect(classifyInsertFailure({ code: "23503", message: "violates foreign key" })).toBe(
      "foreign_key_violation",
    );
  });

  it("does not treat other raised exceptions as rate limits", () => {
    expect(classifyInsertFailure({ code: "P0001", message: "something else" })).toBe("unknown");
  });

  it("classifies everything else as unknown", () => {
    expect(classifyInsertFailure({ code: "42P01", message: "relation missing" })).toBe("unknown");
    expect(classifyInsertFailure({})).toBe("unknown");
  });
});

describe("StoreError", () => {
  it("carries the operation and code but never row data", () => {
    const error = new StoreError("insert submission", "23514");
    expect(error.message).toBe("insert submission failed (23514)");
  });
});
