import { describe, expect, it } from "vitest";
import {
  adminFormSchema,
  EMPTY_ADMIN_VALUES,
  EMPTY_IDEA_VALUES,
  ideaFormSchema,
  toExistingInput,
  toIdeaInput,
  type AdminFormValues,
  type IdeaFormValues,
} from "./suggestionSchemas";

const GROUP_CODE = "AbCdEfGhIjKlMnOpQrStUv";
const CHANNEL_CODE = "0029VaAbCdEfGhIjKlMnOp_-";
const PHONE = "+5531999999999";

const validAdmin: AdminFormValues = {
  kind: "group",
  name: "Calouros de Engenharia",
  category: { kind: "existing", categoryId: "c1" },
  invite: `https://chat.whatsapp.com/${GROUP_CODE}`,
  description: "",
  contact: { contactWhatsapp: PHONE, isContactConsented: true },
  declaration: true,
};

const validIdea: IdeaFormValues = {
  name: "Monitoria de Cálculo",
  category: { kind: "new", name: "Monitorias" },
  pitch: "Um grupo para combinar monitorias de cálculo entre os alunos.",
  contact: { contactWhatsapp: "", isContactConsented: false },
};

function issuesOf(schema: typeof adminFormSchema | typeof ideaFormSchema, values: unknown) {
  const result = schema.safeParse(values);
  if (result.success) {
    return {};
  }
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
  );
}

describe("adminFormSchema", () => {
  it("accepts a complete form", () => {
    expect(adminFormSchema.safeParse(validAdmin).success).toBe(true);
  });

  it("rejects the empty form on every required field", () => {
    expect(issuesOf(adminFormSchema, EMPTY_ADMIN_VALUES)).toEqual({
      name: "fields.nameInvalid",
      category: "fields.categoryRequired",
      invite: "fields.inviteRequired",
      "contact.contactWhatsapp": "phone.invalid",
      declaration: "suggest.admin.declarationRequired",
    });
  });

  it("applies the name bounds", () => {
    expect(issuesOf(adminFormSchema, { ...validAdmin, name: "ab" })).toEqual({
      name: "fields.nameInvalid",
    });
    expect(issuesOf(adminFormSchema, { ...validAdmin, name: "a".repeat(101) })).toEqual({
      name: "fields.nameInvalid",
    });
  });

  it("treats a blank description as absent and bounds a filled one", () => {
    expect(issuesOf(adminFormSchema, { ...validAdmin, description: "   " })).toEqual({});
    expect(issuesOf(adminFormSchema, { ...validAdmin, description: "curto" })).toEqual({
      description: "fields.descriptionInvalid",
    });
    expect(issuesOf(adminFormSchema, { ...validAdmin, description: "x".repeat(301) })).toEqual({
      description: "fields.descriptionInvalid",
    });
  });

  it("validates the invite against the selected kind", () => {
    expect(issuesOf(adminFormSchema, { ...validAdmin, invite: "curto" })).toEqual({
      invite: "fields.inviteInvalid_group",
    });
    expect(issuesOf(adminFormSchema, { ...validAdmin, kind: "channel", invite: "curto" })).toEqual({
      invite: "fields.inviteInvalid_channel",
    });
    expect(
      issuesOf(adminFormSchema, {
        ...validAdmin,
        kind: "channel",
        invite: `https://whatsapp.com/channel/${CHANNEL_CODE}`,
      }),
    ).toEqual({});
  });

  it("flags a link of the other kind", () => {
    expect(
      issuesOf(adminFormSchema, {
        ...validAdmin,
        invite: `https://whatsapp.com/channel/${CHANNEL_CODE}`,
      }),
    ).toEqual({ invite: "errors.wrongLinkType" });
  });

  it("requires a complete phone", () => {
    expect(
      issuesOf(adminFormSchema, {
        ...validAdmin,
        contact: { contactWhatsapp: "+55319999", isContactConsented: true },
      }),
    ).toEqual({ "contact.contactWhatsapp": "phone.invalid" });
  });

  it("tells a landline apart from a mobile", () => {
    expect(
      issuesOf(adminFormSchema, {
        ...validAdmin,
        contact: { contactWhatsapp: "+553133334444", isContactConsented: true },
      }),
    ).toEqual({ "contact.contactWhatsapp": "phone.landline" });
  });

  it("asks for the missing 9 on an old-style mobile", () => {
    expect(
      issuesOf(adminFormSchema, {
        ...validAdmin,
        contact: { contactWhatsapp: "+553199998888", isContactConsented: true },
      }),
    ).toEqual({ "contact.contactWhatsapp": "phone.missingNinth" });
  });

  it("requires consent once a phone is present", () => {
    expect(
      issuesOf(adminFormSchema, {
        ...validAdmin,
        contact: { contactWhatsapp: PHONE, isContactConsented: false },
      }),
    ).toEqual({ "contact.isContactConsented": "phone.consentRequired" });
  });

  it("requires the admin declaration", () => {
    expect(issuesOf(adminFormSchema, { ...validAdmin, declaration: false })).toEqual({
      declaration: "suggest.admin.declarationRequired",
    });
  });
});

describe("ideaFormSchema", () => {
  it("accepts an idea without a phone", () => {
    expect(ideaFormSchema.safeParse(validIdea).success).toBe(true);
  });

  it("rejects the empty form on name, category and pitch only", () => {
    expect(issuesOf(ideaFormSchema, EMPTY_IDEA_VALUES)).toEqual({
      name: "fields.nameInvalid",
      category: "fields.categoryRequired",
      pitch: "fields.pitchInvalid",
    });
  });

  it("rejects a pitch under 20 characters", () => {
    expect(issuesOf(ideaFormSchema, { ...validIdea, pitch: "x".repeat(19) })).toEqual({
      pitch: "fields.pitchInvalid",
    });
  });

  it("makes consent required once a phone is typed", () => {
    expect(
      issuesOf(ideaFormSchema, {
        ...validIdea,
        contact: { contactWhatsapp: PHONE, isContactConsented: false },
      }),
    ).toEqual({ "contact.isContactConsented": "phone.consentRequired" });
    expect(
      issuesOf(ideaFormSchema, {
        ...validIdea,
        contact: { contactWhatsapp: PHONE, isContactConsented: true },
      }),
    ).toEqual({});
  });

  it("rejects an incomplete phone", () => {
    expect(
      issuesOf(ideaFormSchema, {
        ...validIdea,
        contact: { contactWhatsapp: "+5531", isContactConsented: true },
      }),
    ).toEqual({ "contact.contactWhatsapp": "phone.invalid" });
  });
});

describe("toExistingInput", () => {
  it("sends the extracted code, never the link", () => {
    expect(toExistingInput(validAdmin)).toEqual({
      kind: "group",
      groupName: "Calouros de Engenharia",
      category: { categoryId: "c1" },
      description: null,
      inviteCode: GROUP_CODE,
      contactWhatsapp: PHONE,
    });
  });

  it("reads a bare code as the selected kind and trims text", () => {
    expect(
      toExistingInput({
        ...validAdmin,
        kind: "channel",
        invite: `  ${CHANNEL_CODE} `,
        name: "  Canal  ",
        description: "  Avisos do curso.  ",
      }),
    ).toMatchObject({
      kind: "channel",
      inviteCode: CHANNEL_CODE,
      groupName: "Canal",
      description: "Avisos do curso.",
    });
  });

  it("proposes a new category by name", () => {
    expect(
      toExistingInput({ ...validAdmin, category: { kind: "new", name: " Atléticas " } })?.category,
    ).toEqual({ suggestedCategoryName: "Atléticas" });
  });

  it("returns null for an invalid form", () => {
    expect(toExistingInput(EMPTY_ADMIN_VALUES)).toBeNull();
  });
});

describe("toIdeaInput", () => {
  it("maps an idea with no phone to a null contact", () => {
    expect(toIdeaInput(validIdea)).toEqual({
      groupName: "Monitoria de Cálculo",
      category: { suggestedCategoryName: "Monitorias" },
      pitch: validIdea.pitch,
      contactWhatsapp: null,
    });
  });

  it("keeps the phone when typed with consent", () => {
    expect(
      toIdeaInput({ ...validIdea, contact: { contactWhatsapp: PHONE, isContactConsented: true } })
        ?.contactWhatsapp,
    ).toBe(PHONE);
  });

  it("returns null for an invalid form", () => {
    expect(toIdeaInput(EMPTY_IDEA_VALUES)).toBeNull();
  });
});
