import { describe, expect, it } from "vitest";
import { adminLoginSchema, emptyAdminLoginValues } from "@/utils/adminLoginSchema";

describe("adminLoginSchema", () => {
  it("starts empty", () => {
    expect(emptyAdminLoginValues).toEqual({ email: "", password: "" });
  });

  it("accepts a filled email and password", () => {
    expect(adminLoginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });

  it.each([
    ["empty email", { email: "", password: "x" }],
    ["malformed email", { email: "nope", password: "x" }],
    ["empty password", { email: "a@b.co", password: "" }],
  ])("rejects %s", (_name, values) => {
    expect(adminLoginSchema.safeParse(values).success).toBe(false);
  });
});
