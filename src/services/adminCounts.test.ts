import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminSessionExpiredError, fetchPendingCounts } from "@/services/adminCounts";

const select = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());

vi.mock("@/services/adminSupabase", () => ({ getAdminClient: () => ({ from }) }));

describe("fetchPendingCounts", () => {
  beforeEach(() => {
    select.mockReset();
    from.mockReset();
    from.mockReturnValue({ select });
  });

  it("asks for head-only exact counts and returns both numbers", async () => {
    select.mockImplementation(() => Promise.resolve({ count: 3, error: null }));

    await expect(fetchPendingCounts()).resolves.toEqual({ submissions: 3, reports: 3 });

    expect(from.mock.calls.map(([table]) => table).sort()).toEqual(["reports", "submissions"]);
    select.mock.calls.forEach(([columns, options]) => {
      expect(columns).toBe("id");
      expect(options).toEqual({ count: "exact", head: true });
    });
  });

  it("treats a missing count as zero", async () => {
    select.mockResolvedValue({ count: null, error: null });

    await expect(fetchPendingCounts()).resolves.toEqual({ submissions: 0, reports: 0 });
  });

  it("raises the expiry error for an unauthorized response", async () => {
    select.mockResolvedValue({ count: null, error: { message: "JWT expired", code: "PGRST301" } });

    await expect(fetchPendingCounts()).rejects.toBeInstanceOf(AdminSessionExpiredError);
  });

  it("raises a plain error for other failures", async () => {
    select.mockResolvedValue({ count: null, error: { message: "boom", code: "XX000" } });

    const failure = await fetchPendingCounts().catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toBeInstanceOf(AdminSessionExpiredError);
  });
});
