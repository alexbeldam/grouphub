import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminSessionExpiredError } from "@/services/adminCounts";
import { AdminActionError } from "@/services/adminGroups";
import {
  deleteCategory,
  fetchAdminCategoryList,
  moveCategory,
  renameCategory,
} from "@/services/adminCategories";

const rpc = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());

vi.mock("@/services/adminSupabase", () => ({ getAdminClient: () => ({ rpc, from }) }));

describe("fetchAdminCategoryList", () => {
  beforeEach(() => {
    from.mockReset();
  });

  function stubTables(categories: unknown, usage: unknown) {
    const order = vi.fn();
    const orderChain = { order };
    order.mockReturnValueOnce(orderChain).mockResolvedValueOnce({ data: categories, error: null });
    from.mockImplementation((table: string) => ({
      select: vi.fn(() =>
        table === "categories" ? orderChain : Promise.resolve({ data: usage, error: null }),
      ),
    }));
    return order;
  }

  it("orders by sort_order then name and attaches the usage counts", async () => {
    const order = stubTables(
      [
        { id: "c1", name: "Calculo", sort_order: 1 },
        { id: "c2", name: "Fisica", sort_order: 2 },
      ],
      [
        { category_id: "c1", group_count: 3, pending_submission_count: 1 },
        { category_id: "c2", group_count: 0, pending_submission_count: 0 },
      ],
    );

    await expect(fetchAdminCategoryList()).resolves.toEqual([
      { id: "c1", name: "Calculo", groupCount: 3, pendingSubmissionCount: 1 },
      { id: "c2", name: "Fisica", groupCount: 0, pendingSubmissionCount: 0 },
    ]);
    expect(from.mock.calls.map(([table]) => table).sort()).toEqual([
      "categories",
      "category_usage",
    ]);
    expect(order.mock.calls).toEqual([["sort_order"], ["name"]]);
  });

  it("treats a category without a usage row as unused", async () => {
    stubTables([{ id: "c1", name: "Calculo", sort_order: 1 }], []);

    await expect(fetchAdminCategoryList()).resolves.toEqual([
      { id: "c1", name: "Calculo", groupCount: 0, pendingSubmissionCount: 0 },
    ]);
  });
});

describe("renameCategory and moveCategory", () => {
  beforeEach(() => {
    rpc.mockReset();
    from.mockReset();
    rpc.mockResolvedValue({ data: null, error: null });
  });

  it("renames through the RPC and writes nothing else", async () => {
    await renameCategory("c1", "Novo nome");

    expect(rpc).toHaveBeenCalledWith("rename_category", {
      category_id: "c1",
      new_name: "Novo nome",
    });
    expect(from).not.toHaveBeenCalled();
  });

  it.each(["up", "down"] as const)(
    "moves %s through the RPC and writes nothing else",
    async (direction) => {
      await moveCategory("c1", direction);

      expect(rpc).toHaveBeenCalledWith("move_category", { category_id: "c1", direction });
      expect(from).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["CATEGORY_EXISTS", { message: "CATEGORY_EXISTS", code: "PT409" }],
    ["NOT_FOUND", { message: "NOT_FOUND", code: "PT404" }],
    ["NETWORK", { message: "TypeError: Failed to fetch", code: "" }],
    ["INTERNAL_ERROR", { message: "boom", code: "XX000" }],
  ])("maps a %s rename failure to its stable code", async (code, error) => {
    rpc.mockResolvedValue({ data: null, error });

    const failure = await renameCategory("c1", "Nome").catch((caught: unknown) => caught);

    expect(failure).toBeInstanceOf(AdminActionError);
    expect(failure).toMatchObject({ code });
  });

  it("raises the expiry error for an unauthorized move", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "JWT expired", code: "PGRST301" } });

    await expect(moveCategory("c1", "up")).rejects.toBeInstanceOf(AdminSessionExpiredError);
  });
});

describe("deleteCategory", () => {
  const eq = vi.fn();
  const remove = vi.fn(() => ({ eq }));

  beforeEach(() => {
    eq.mockReset();
    remove.mockClear();
    from.mockReset();
    from.mockReturnValue({ delete: remove });
  });

  it("deletes only the targeted row", async () => {
    eq.mockResolvedValue({ error: null, count: 1 });

    await deleteCategory("c1");

    expect(from).toHaveBeenCalledWith("categories");
    expect(eq).toHaveBeenCalledWith("id", "c1");
  });

  it("maps a foreign key violation to CATEGORY_IN_USE", async () => {
    eq.mockResolvedValue({ error: { message: "violates foreign key", code: "23503" } });

    await expect(deleteCategory("c1")).rejects.toMatchObject({ code: "CATEGORY_IN_USE" });
  });

  it("maps a delete that matched no row to NOT_FOUND", async () => {
    eq.mockResolvedValue({ error: null, count: 0 });

    await expect(deleteCategory("c1")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("maps a network failure", async () => {
    eq.mockResolvedValue({ error: { message: "TypeError: Failed to fetch", code: "" } });

    await expect(deleteCategory("c1")).rejects.toMatchObject({ code: "NETWORK" });
  });
});
