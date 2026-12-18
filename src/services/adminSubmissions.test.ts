import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminSessionExpiredError } from "@/services/adminCounts";
import { AdminActionError } from "@/services/adminGroups";
import {
  approveSubmission,
  dismissSubmission,
  fetchPendingSubmissions,
} from "@/services/adminSubmissions";

const rpc = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());

vi.mock("@/services/adminSupabase", () => ({ getAdminClient: () => ({ rpc, from }) }));

function stubSelect(result: unknown) {
  const order = vi.fn().mockResolvedValue(result);
  const select = vi.fn((_columns: string) => ({ order }));
  from.mockReturnValue({ select });
  return { select, order };
}

beforeEach(() => {
  rpc.mockReset();
  from.mockReset();
});

describe("fetchPendingSubmissions", () => {
  it("maps rows to the domain shape, oldest first, without selecting ip_hash", async () => {
    const { select, order } = stubSelect({
      data: [
        {
          id: "s1",
          kind: "channel",
          suggestion_type: "existing_group",
          group_name: "Canal Calculo",
          description: null,
          invite_code: "abcdefghijklmnopqrstuv",
          category_id: "c1",
          suggested_category_name: null,
          contact_whatsapp: "+5511912345678",
          is_contact_consented: true,
          created_at: "2026-12-10T10:00:00Z",
          categories: { name: "Calculo" },
        },
        {
          id: "s2",
          kind: "group",
          suggestion_type: "group_idea",
          group_name: "Ideia",
          description: "uma ideia com vinte letras",
          invite_code: null,
          category_id: null,
          suggested_category_name: "Novo Tema",
          contact_whatsapp: null,
          is_contact_consented: false,
          created_at: "2026-12-11T10:00:00Z",
          categories: null,
        },
      ],
      error: null,
    });

    await expect(fetchPendingSubmissions()).resolves.toEqual([
      {
        id: "s1",
        kind: "channel",
        suggestionType: "existing_group",
        groupName: "Canal Calculo",
        description: null,
        inviteCode: "abcdefghijklmnopqrstuv",
        categoryName: "Calculo",
        suggestedCategoryName: null,
        contactWhatsapp: "+5511912345678",
        isContactConsented: true,
        createdAt: "2026-12-10T10:00:00Z",
      },
      {
        id: "s2",
        kind: "group",
        suggestionType: "group_idea",
        groupName: "Ideia",
        description: "uma ideia com vinte letras",
        inviteCode: null,
        categoryName: null,
        suggestedCategoryName: "Novo Tema",
        contactWhatsapp: null,
        isContactConsented: false,
        createdAt: "2026-12-11T10:00:00Z",
      },
    ]);
    expect(from).toHaveBeenCalledWith("submissions");
    expect(select.mock.calls[0]?.[0]).not.toContain("ip_hash");
    expect(order).toHaveBeenCalledWith("created_at", { ascending: true });
  });

  it("turns an expired session into AdminSessionExpiredError", async () => {
    stubSelect({ data: null, error: { message: "JWT expired", code: "PGRST301" } });

    await expect(fetchPendingSubmissions()).rejects.toBeInstanceOf(AdminSessionExpiredError);
  });

  it("maps a network failure to a NETWORK action error", async () => {
    stubSelect({ data: null, error: { message: "Failed to fetch" } });

    await expect(fetchPendingSubmissions()).rejects.toMatchObject({ code: "NETWORK" });
  });
});

describe("approveSubmission", () => {
  it("calls approve_submission with the id and the official flag", async () => {
    rpc.mockResolvedValue({ data: "g1", error: null });

    await approveSubmission("s1", true);

    expect(rpc).toHaveBeenCalledWith("approve_submission", {
      submission_id: "s1",
      is_official: true,
    });
  });

  it.each(["NOT_FOUND", "CATEGORY_EXISTS", "INVITE_CODE_IN_USE"] as const)(
    "surfaces %s as an AdminActionError",
    async (code) => {
      rpc.mockResolvedValue({ data: null, error: { message: code } });

      await expect(approveSubmission("s1", false)).rejects.toEqual(new AdminActionError(code));
    },
  );
});

describe("dismissSubmission", () => {
  it("calls dismiss_submission with the id", async () => {
    rpc.mockResolvedValue({ data: null, error: null });

    await dismissSubmission("s1");

    expect(rpc).toHaveBeenCalledWith("dismiss_submission", { submission_id: "s1" });
  });

  it("surfaces NOT_FOUND", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "NOT_FOUND" } });

    await expect(dismissSubmission("s1")).rejects.toEqual(new AdminActionError("NOT_FOUND"));
  });
});
