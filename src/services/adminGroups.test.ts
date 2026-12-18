import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AdminActionError,
  createGroup,
  fetchAdminCategories,
  fetchAdminGroups,
  fetchExportSnapshot,
  updateGroup,
  type AdminGroupInput,
} from "@/services/adminGroups";
import { AdminSessionExpiredError } from "@/services/adminCounts";
import { makeAdminGroup, makeGroupRow } from "@/utils/testFactories";

const rpc = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());

vi.mock("@/services/adminSupabase", () => ({ getAdminClient: () => ({ rpc, from }) }));

const CODE = "a".repeat(22);

function input(overrides: Partial<AdminGroupInput> = {}): AdminGroupInput {
  return {
    kind: "group",
    name: "Calculo Um",
    description: null,
    inviteCode: CODE,
    isOfficial: false,
    status: "active",
    category: { kind: "existing", categoryId: "category-1" },
    ...overrides,
  };
}

describe("createGroup", () => {
  beforeEach(() => {
    rpc.mockReset();
    from.mockReset();
    rpc.mockResolvedValue({ data: "new-id", error: null });
  });

  it("sends only the editable fields, never slug, order or timestamps", async () => {
    await createGroup(input({ description: "Descricao do grupo" }));

    expect(rpc).toHaveBeenCalledWith("create_group", {
      group_kind: "group",
      group_name: "Calculo Um",
      group_description: "Descricao do grupo",
      code: CODE,
      official: false,
      group_status: "active",
      target_category_id: "category-1",
      new_category_name: undefined,
    });
  });

  it("sends a new category as a name and leaves an empty description out", async () => {
    await createGroup(input({ category: { kind: "new", name: "Tema Novo" } }));

    const [, args] = rpc.mock.calls[0] ?? [];
    expect(args).toMatchObject({ new_category_name: "Tema Novo" });
    expect(args.target_category_id).toBeUndefined();
    expect(args.group_description).toBeUndefined();
  });

  it.each([
    ["INVITE_CODE_IN_USE", { message: "INVITE_CODE_IN_USE", code: "PT409" }],
    ["CATEGORY_EXISTS", { message: "CATEGORY_EXISTS", code: "PT409" }],
    ["NOT_FOUND", { message: "NOT_FOUND", code: "PT404" }],
    ["INVALID_PAYLOAD", { message: "violates check constraint", code: "23514" }],
    ["NETWORK", { message: "TypeError: Failed to fetch", code: "" }],
    ["INTERNAL_ERROR", { message: "boom", code: "XX000" }],
  ])("maps a %s failure to its stable code", async (code, error) => {
    rpc.mockResolvedValue({ data: null, error });

    const failure = await createGroup(input()).catch((caught: unknown) => caught);

    expect(failure).toBeInstanceOf(AdminActionError);
    expect(failure).toMatchObject({ code });
  });

  it("raises the expiry error for an unauthorized response", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "JWT expired", code: "PGRST301" } });

    await expect(createGroup(input())).rejects.toBeInstanceOf(AdminSessionExpiredError);
  });
});

describe("updateGroup", () => {
  beforeEach(() => {
    rpc.mockReset();
    rpc.mockResolvedValue({ data: null, error: null });
  });

  it("targets the group and never sends the kind", async () => {
    await updateGroup("group-9", input({ status: "soft_deleted", isOfficial: true }));

    const [name, args] = rpc.mock.calls[0] ?? [];
    expect(name).toBe("update_group");
    expect(args).toMatchObject({
      group_id: "group-9",
      group_status: "soft_deleted",
      official: true,
    });
    expect(args).not.toHaveProperty("group_kind");
  });
});

describe("admin reads", () => {
  beforeEach(() => {
    from.mockReset();
  });

  it("selects every group column and the category", async () => {
    const limit = vi.fn().mockResolvedValue({ data: [makeAdminGroup()], error: null });
    const select = vi.fn().mockReturnValue({ limit });
    from.mockReturnValue({ select });

    await expect(fetchAdminGroups()).resolves.toHaveLength(1);

    expect(from).toHaveBeenCalledWith("groups");
    expect(select.mock.calls[0]?.[0]).toMatch(/^\*,/);
    expect(select.mock.calls[0]?.[0]).toContain("categories(");
  });

  it("reads all columns of both tables for the export", async () => {
    const group = makeGroupRow();
    const tables: Record<string, unknown> = {
      categories: [{ id: "c1", name: "Geral", slug: "geral", sort_order: 1, created_at: "x" }],
      groups: [group],
    };
    from.mockImplementation((table: string) => ({
      select: vi.fn((columns: string) => {
        expect(columns).toBe("*");
        return Promise.resolve({ data: tables[table], error: null });
      }),
    }));

    const snapshot = await fetchExportSnapshot();

    expect(from.mock.calls.map(([table]) => table).sort()).toEqual(["categories", "groups"]);
    expect(snapshot.groups).toEqual([group]);
    expect(snapshot.categories).toEqual(tables["categories"]);
  });

  it("reads categories in display order", async () => {
    const order = vi.fn().mockResolvedValue({
      data: [{ id: "c1", name: "Geral", sort_order: 1 }],
      error: null,
    });
    const select = vi.fn().mockReturnValue({ order });
    from.mockReturnValue({ select });

    await expect(fetchAdminCategories()).resolves.toEqual([{ id: "c1", name: "Geral" }]);

    expect(from).toHaveBeenCalledWith("categories");
    expect(order).toHaveBeenCalledWith("sort_order");
  });

  it("maps a failed read to a stable code", async () => {
    const limit = vi.fn().mockResolvedValue({ data: null, error: { message: "boom", code: "XX" } });
    from.mockReturnValue({ select: vi.fn().mockReturnValue({ limit }) });

    await expect(fetchAdminGroups()).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
  });
});
