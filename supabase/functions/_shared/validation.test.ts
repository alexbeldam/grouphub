import { describe, expect, it } from "vitest";
import type { ApiError } from "./error-codes.ts";
import {
  assertAdminClaim,
  brazilianNumberIssue,
  isE164,
  isUuid,
  optionalText,
  readContactChoice,
  requiredText,
  type TextBounds,
} from "./validation.ts";

const PHONE = "+5511912345678";

function invalidFieldOf(action: () => unknown): string | undefined {
  try {
    action();
  } catch (error) {
    expect((error as ApiError).code).toBe("INVALID_PAYLOAD");
    return (error as ApiError).field;
  }
  throw new Error("expected a rejection");
}

const NAME_BOUNDS: TextBounds = { min: 3, max: 100 };

describe("requiredText", () => {
  it("returns the trimmed value", () => {
    expect(requiredText("  Calculo I  ", NAME_BOUNDS)).toBe("Calculo I");
  });

  it("rejects non-strings", () => {
    expect(requiredText(42, NAME_BOUNDS)).toBeNull();
    expect(requiredText(undefined, NAME_BOUNDS)).toBeNull();
    expect(requiredText(null, NAME_BOUNDS)).toBeNull();
  });

  it("measures length after trimming", () => {
    expect(requiredText("  ab  ", NAME_BOUNDS)).toBeNull();
    expect(requiredText("  abc  ", NAME_BOUNDS)).toBe("abc");
  });

  it("accepts the exact maximum and rejects one over", () => {
    expect(requiredText("a".repeat(100), NAME_BOUNDS)).toBe("a".repeat(100));
    expect(requiredText("a".repeat(101), NAME_BOUNDS)).toBeNull();
  });

  it("counts characters, not UTF-16 units", () => {
    expect(requiredText("😀".repeat(3), NAME_BOUNDS)).toBe("😀😀😀");
  });
});

describe("optionalText", () => {
  const DESCRIPTION_BOUNDS: TextBounds = { min: 10, max: 300 };

  it("treats absent, null, empty and whitespace-only values as not provided", () => {
    expect(optionalText(undefined, DESCRIPTION_BOUNDS)).toEqual({ valid: true, value: null });
    expect(optionalText(null, DESCRIPTION_BOUNDS)).toEqual({ valid: true, value: null });
    expect(optionalText("", DESCRIPTION_BOUNDS)).toEqual({ valid: true, value: null });
    expect(optionalText("   \n", DESCRIPTION_BOUNDS)).toEqual({ valid: true, value: null });
  });

  it("returns the trimmed value when within bounds", () => {
    expect(optionalText("  uma descricao valida  ", DESCRIPTION_BOUNDS)).toEqual({
      valid: true,
      value: "uma descricao valida",
    });
  });

  it("rejects a filled value outside the bounds", () => {
    expect(optionalText("curto", DESCRIPTION_BOUNDS)).toEqual({ valid: false });
    expect(optionalText("a".repeat(301), DESCRIPTION_BOUNDS)).toEqual({ valid: false });
  });

  it("rejects a non-string value", () => {
    expect(optionalText(7, DESCRIPTION_BOUNDS)).toEqual({ valid: false });
  });
});

describe("isE164", () => {
  it.each(["+5511912345678", "+12025550123", "+12345678", "+123456789012345"])(
    "accepts %s",
    (value) => {
      expect(isE164(value)).toBe(true);
    },
  );

  it.each([
    ["without plus", "5511912345678"],
    ["leading zero country code", "+0511912345678"],
    ["too short", "+1234567"],
    ["too long", "+1234567890123456"],
    ["letters", "+55119123abcde"],
    ["formatting", "+55 (11) 91234-5678"],
    ["empty", ""],
  ])("rejects %s", (_label, value) => {
    expect(isE164(value)).toBe(false);
  });

  it("rejects non-strings", () => {
    expect(isE164(5511912345678)).toBe(false);
  });
});

describe("isUuid", () => {
  it("accepts a v4 uuid", () => {
    expect(isUuid("3f2b8c1e-5d4a-4b7e-9c1d-2a6f8e0b4c7d")).toBe(true);
  });

  it.each(["", "not-a-uuid", "3f2b8c1e5d4a4b7e9c1d2a6f8e0b4c7d", 42, null])(
    "rejects %s",
    (value) => {
      expect(isUuid(value)).toBe(false);
    },
  );
});

describe("readContactChoice", () => {
  it("accepts a number with consent", () => {
    expect(
      readContactChoice(
        { contact_whatsapp: PHONE, is_contact_consented: true },
        { required: false },
      ),
    ).toEqual({ contactWhatsapp: PHONE, isContactConsented: true });
  });

  it.each([
    ["omitted", {}],
    ["blank", { contact_whatsapp: "  ", is_contact_consented: false }],
    ["null", { contact_whatsapp: null }],
  ])("accepts no number when %s", (_label, body) => {
    expect(readContactChoice(body, { required: false })).toEqual({
      contactWhatsapp: null,
      isContactConsented: false,
    });
  });

  it("trims the number", () => {
    const body = { contact_whatsapp: ` ${PHONE} `, is_contact_consented: true };
    expect(readContactChoice(body, { required: false }).contactWhatsapp).toBe(PHONE);
  });

  it.each([
    ["a number without consent", { contact_whatsapp: PHONE }],
    ["a number with consent false", { contact_whatsapp: PHONE, is_contact_consented: false }],
    ["a non-boolean consent", { contact_whatsapp: PHONE, is_contact_consented: "yes" }],
  ])("rejects %s on the consent field", (_label, body) => {
    expect(invalidFieldOf(() => readContactChoice(body, { required: false }))).toBe(
      "is_contact_consented",
    );
  });

  it("rejects consent without a number", () => {
    expect(
      invalidFieldOf(() => readContactChoice({ is_contact_consented: true }, { required: false })),
    ).toBe("is_contact_consented");
  });

  it.each([
    ["a local number", { contact_whatsapp: "11912345678", is_contact_consented: true }],
    ["a non-string number", { contact_whatsapp: 5511, is_contact_consented: true }],
  ])("rejects %s on the contact field", (_label, body) => {
    expect(invalidFieldOf(() => readContactChoice(body, { required: false }))).toBe(
      "contact_whatsapp",
    );
  });

  it("rejects a missing number when one is required", () => {
    expect(invalidFieldOf(() => readContactChoice({}, { required: true }))).toBe(
      "contact_whatsapp",
    );
  });
});

describe("assertAdminClaim", () => {
  it("accepts true", () => {
    expect(() =>
      assertAdminClaim({ is_content_attested: true }, "is_content_attested"),
    ).not.toThrow();
  });

  it.each([false, undefined, "true", 1])("rejects %s on the named field", (value) => {
    expect(invalidFieldOf(() => assertAdminClaim({ flag: value }, "flag"))).toBe("flag");
  });
});

describe("brazilianNumberIssue", () => {
  it.each(["+553133334444", "+552133334444", "+555133334444"])(
    "flags %s as a landline",
    (value) => {
      expect(brazilianNumberIssue(value)).toBe("landline");
    },
  );

  it.each(["+553199998888", "+556199998888", "+559999998888"])(
    "flags %s as a mobile missing the 9",
    (value) => {
      expect(brazilianNumberIssue(value)).toBe("missingNinth");
    },
  );

  it.each(["+5531999998888", "+5511912345678", "+14155552671", "+351912345678", "+5531"])(
    "accepts %s",
    (value) => {
      expect(brazilianNumberIssue(value)).toBeNull();
    },
  );
});

function rejectionOf(action: () => unknown): ApiError {
  try {
    action();
  } catch (error) {
    return error as ApiError;
  }
  throw new Error("expected a rejection");
}

describe("readContactChoice Brazilian numbers", () => {
  it("rejects a landline with its own code on the phone field", () => {
    const error = rejectionOf(() =>
      readContactChoice(
        { contact_whatsapp: "+553133334444", is_contact_consented: true },
        { required: false },
      ),
    );

    expect(error.code).toBe("LANDLINE_NUMBER");
    expect(error.field).toBe("contact_whatsapp");
  });

  it("rejects a mobile missing the 9 with its own code on the phone field", () => {
    const error = rejectionOf(() =>
      readContactChoice(
        { contact_whatsapp: "+553199998888", is_contact_consented: true },
        { required: true },
      ),
    );

    expect(error.code).toBe("MISSING_NINTH_DIGIT");
    expect(error.field).toBe("contact_whatsapp");
  });
});
