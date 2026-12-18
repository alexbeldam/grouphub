import { describe, expect, it } from "vitest";
import { contactPair, descriptionField, detailsField, nameField, pitchField } from "./formRules";

describe("text fields", () => {
  it("applies the name bounds after trimming", () => {
    expect(nameField.safeParse("ab").success).toBe(false);
    expect(nameField.safeParse("  abc  ").data).toBe("abc");
    expect(nameField.safeParse("a".repeat(101)).success).toBe(false);
  });

  it("applies description and pitch bounds", () => {
    expect(descriptionField.safeParse("x".repeat(9)).success).toBe(false);
    expect(descriptionField.safeParse("x".repeat(300)).success).toBe(true);
    expect(pitchField.safeParse("x".repeat(19)).success).toBe(false);
    expect(pitchField.safeParse("x".repeat(301)).success).toBe(false);
  });

  it("treats an empty optional details as absent", () => {
    expect(detailsField.safeParse("   ").data).toBeNull();
    expect(detailsField.safeParse("short").success).toBe(false);
    expect(detailsField.safeParse("long enough text").success).toBe(true);
  });
});

describe("contactPair", () => {
  it("accepts no phone without consent", () => {
    expect(contactPair.safeParse({ contactWhatsapp: "", isContactConsented: false }).success).toBe(
      true,
    );
  });

  it("accepts an E.164 phone with consent", () => {
    expect(
      contactPair.safeParse({ contactWhatsapp: "+5531999999999", isContactConsented: true })
        .success,
    ).toBe(true);
  });

  it("rejects a phone without consent", () => {
    expect(
      contactPair.safeParse({ contactWhatsapp: "+5531999999999", isContactConsented: false })
        .success,
    ).toBe(false);
  });

  it("rejects consent without a phone", () => {
    expect(contactPair.safeParse({ contactWhatsapp: "", isContactConsented: true }).success).toBe(
      false,
    );
  });

  it("rejects an E.164 number that is incomplete for its country", () => {
    expect(
      contactPair.safeParse({ contactWhatsapp: "+55319999999", isContactConsented: true }).success,
    ).toBe(false);
  });

  it("rejects a malformed phone", () => {
    expect(
      contactPair.safeParse({ contactWhatsapp: "31999999999", isContactConsented: true }).success,
    ).toBe(false);
  });
});
