import { describe, expect, it } from "vitest";
import {
  adminGroupSchema,
  EMPTY_ADMIN_GROUP_VALUES,
  toAdminGroupInput,
  type AdminGroupFormValues,
} from "./adminGroupSchema";

const CODE = "AbCdEfGhIjKlMnOpQrStUv";

const valid: AdminGroupFormValues = {
  kind: "group",
  name: "  Calouros de Engenharia ",
  category: { kind: "existing", categoryId: "c1" },
  invite: `https://chat.whatsapp.com/${CODE}?mode=r`,
  description: "",
  isOfficial: true,
  status: "active",
};

function issues(values: unknown) {
  const result = adminGroupSchema.safeParse(values);
  if (result.success) {
    return {};
  }
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
  );
}

describe("adminGroupSchema", () => {
  it("accepts a complete form", () => {
    expect(adminGroupSchema.safeParse(valid).success).toBe(true);
  });

  it("flags every required field of the empty form", () => {
    expect(issues(EMPTY_ADMIN_GROUP_VALUES)).toEqual({
      name: "fields.nameInvalid",
      category: "fields.categoryRequired",
      invite: "fields.inviteRequired",
    });
  });

  it("rejects a channel marked as full", () => {
    expect(issues({ ...valid, kind: "channel", invite: "x".repeat(22), status: "full" })).toEqual({
      status: "admin.groups.editor.channelNotFull",
    });
  });

  it("rejects a description outside the bounds but allows it empty", () => {
    expect(issues({ ...valid, description: "curta" })).toEqual({
      description: "fields.descriptionInvalid",
    });
    expect(adminGroupSchema.safeParse({ ...valid, description: "   " }).success).toBe(true);
  });
});

describe("toAdminGroupInput", () => {
  it("keeps only the extracted code and trims the text", () => {
    expect(toAdminGroupInput(valid)).toEqual({
      kind: "group",
      name: "Calouros de Engenharia",
      description: null,
      inviteCode: CODE,
      isOfficial: true,
      status: "active",
      category: { kind: "existing", categoryId: "c1" },
    });
  });

  it("trims a new category name", () => {
    const input = toAdminGroupInput({ ...valid, category: { kind: "new", name: " Tema " } });

    expect(input?.category).toEqual({ kind: "new", name: "Tema" });
  });

  it("returns null for an invalid form", () => {
    expect(toAdminGroupInput(EMPTY_ADMIN_GROUP_VALUES)).toBeNull();
  });
});
