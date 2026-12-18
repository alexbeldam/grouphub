import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminSessionExpiredError } from "@/services/adminCounts";
import { AdminActionError } from "@/services/adminGroups";
import { fetchPendingReports, resolveReport } from "@/services/adminReports";

const rpc = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());

vi.mock("@/services/adminSupabase", () => ({ getAdminClient: () => ({ rpc, from }) }));

function stubSelect(result: unknown) {
  const order = vi.fn().mockResolvedValue(result);
  const select = vi.fn((_columns: string) => ({ order }));
  from.mockReturnValue({ select });
  return { select, order };
}

const GROUP_ROW = {
  id: "g1",
  name: "Calculo 1",
  kind: "channel",
  status: "link_broken",
  invite_code: "abcdefghijklmnopqrstuv",
  categories: { name: "Calculo" },
};

beforeEach(() => {
  rpc.mockReset();
  from.mockReset();
});

describe("fetchPendingReports", () => {
  it("maps rows to the domain shape, oldest first, without selecting ip_hash", async () => {
    const { select, order } = stubSelect({
      data: [
        {
          id: "r1",
          reason: "broken_link",
          new_invite_code: "zyxwvutsrqponmlkjihgfe",
          is_group_admin: false,
          details: null,
          contact_whatsapp: "+5511912345678",
          is_contact_consented: true,
          created_at: "2026-12-10T10:00:00Z",
          groups: GROUP_ROW,
        },
      ],
      error: null,
    });

    await expect(fetchPendingReports()).resolves.toEqual([
      {
        id: "r1",
        reason: "broken_link",
        newInviteCode: "zyxwvutsrqponmlkjihgfe",
        isGroupAdmin: false,
        details: null,
        contactWhatsapp: "+5511912345678",
        isContactConsented: true,
        createdAt: "2026-12-10T10:00:00Z",
        group: {
          id: "g1",
          name: "Calculo 1",
          kind: "channel",
          status: "link_broken",
          inviteCode: "abcdefghijklmnopqrstuv",
          categoryName: "Calculo",
        },
      },
    ]);
    expect(from).toHaveBeenCalledWith("reports");
    expect(select.mock.calls[0]?.[0]).not.toContain("ip_hash");
    expect(order).toHaveBeenCalledWith("created_at", { ascending: true });
  });

  it("skips rows with an unknown reason or a missing group", async () => {
    stubSelect({
      data: [
        {
          id: "r1",
          reason: "mystery",
          new_invite_code: null,
          is_group_admin: false,
          details: null,
          contact_whatsapp: null,
          is_contact_consented: false,
          created_at: "2026-12-10T10:00:00Z",
          groups: GROUP_ROW,
        },
        {
          id: "r2",
          reason: "full",
          new_invite_code: null,
          is_group_admin: false,
          details: null,
          contact_whatsapp: null,
          is_contact_consented: false,
          created_at: "2026-12-10T10:00:00Z",
          groups: null,
        },
      ],
      error: null,
    });

    await expect(fetchPendingReports()).resolves.toEqual([]);
  });

  it("turns an expired session into AdminSessionExpiredError", async () => {
    stubSelect({ data: null, error: { message: "JWT expired", code: "PGRST301" } });

    await expect(fetchPendingReports()).rejects.toBeInstanceOf(AdminSessionExpiredError);
  });

  it("maps a network failure to a NETWORK action error", async () => {
    stubSelect({ data: null, error: { message: "Failed to fetch" } });

    await expect(fetchPendingReports()).rejects.toMatchObject({ code: "NETWORK" });
  });
});

describe("resolveReport", () => {
  it("dismisses without a status", async () => {
    rpc.mockResolvedValue({ data: null, error: null });

    await resolveReport("r1", { action: "dismiss" });

    expect(rpc).toHaveBeenCalledWith("resolve_report", {
      report_id: "r1",
      action: "dismiss",
    });
  });

  it("applies a new link without a status", async () => {
    rpc.mockResolvedValue({ data: null, error: null });

    await resolveReport("r1", { action: "apply_new_link" });

    expect(rpc).toHaveBeenCalledWith("resolve_report", {
      report_id: "r1",
      action: "apply_new_link",
    });
  });

  it("updates the status with the chosen one", async () => {
    rpc.mockResolvedValue({ data: null, error: null });

    await resolveReport("r1", { action: "update_status", newStatus: "soft_deleted" });

    expect(rpc).toHaveBeenCalledWith("resolve_report", {
      report_id: "r1",
      action: "update_status",
      new_status: "soft_deleted",
    });
  });

  it.each(["NOT_FOUND", "GROUP_NOT_AVAILABLE", "INVALID_PAYLOAD"] as const)(
    "surfaces %s as an AdminActionError",
    async (code) => {
      rpc.mockResolvedValue({ data: null, error: { message: code } });

      await expect(resolveReport("r1", { action: "dismiss" })).rejects.toEqual(
        new AdminActionError(code),
      );
    },
  );
});
