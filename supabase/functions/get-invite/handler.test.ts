import { describe, expect, it } from "vitest";
import type { ApiError } from "../_shared/error-codes.ts";
import type { GroupStatus, ListingKind } from "../_shared/domain.ts";
import { createGetInviteHandler, type InviteStore, type InviteTarget } from "./handler.ts";

const GROUP_ID = "3f2b8c1e-5d4a-4b7e-9c1d-2a6f8e0b4c7d";
const GROUP_CODE = "Ab3dEfGh1JkLmN0pQrStUv";
const CHANNEL_CODE = "0029VaAbCdEf_gHiJkLmN-1";

function storeWith(target: InviteTarget | null): InviteStore {
  return { findInviteTarget: async (id) => (id === GROUP_ID ? target : null) };
}

function target(kind: ListingKind, status: GroupStatus, inviteCode: string): InviteTarget {
  return { kind, status, inviteCode };
}

async function rejection(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    return error as ApiError;
  }
  throw new Error("expected a rejection");
}

const context = (body: Record<string, unknown>) => ({ body, ipHash: "hash" });

describe("get-invite", () => {
  it("returns the group invite URL for an active group", async () => {
    const handle = createGetInviteHandler(storeWith(target("group", "active", GROUP_CODE)));
    expect(await handle(context({ group_id: GROUP_ID }))).toEqual({
      status: 200,
      body: { invite_url: `https://chat.whatsapp.com/${GROUP_CODE}` },
    });
  });

  it("builds the channel URL from the listing kind", async () => {
    const handle = createGetInviteHandler(storeWith(target("channel", "active", CHANNEL_CODE)));
    expect(await handle(context({ group_id: GROUP_ID }))).toEqual({
      status: 200,
      body: { invite_url: `https://whatsapp.com/channel/${CHANNEL_CODE}` },
    });
  });

  it.each(["full", "link_broken", "soft_deleted"] as const)(
    "answers GROUP_NOT_AVAILABLE for a %s listing",
    async (status) => {
      const handle = createGetInviteHandler(storeWith(target("group", status, GROUP_CODE)));
      const error = await rejection(handle(context({ group_id: GROUP_ID })));
      expect(error.code).toBe("GROUP_NOT_AVAILABLE");
    },
  );

  it("answers GROUP_NOT_AVAILABLE for an unknown group", async () => {
    const handle = createGetInviteHandler(storeWith(null));
    const error = await rejection(handle(context({ group_id: GROUP_ID })));
    expect(error.code).toBe("GROUP_NOT_AVAILABLE");
  });

  it.each([[undefined], [null], [42], ["not-a-uuid"]])(
    "rejects group_id %j as INVALID_PAYLOAD",
    async (groupId) => {
      const handle = createGetInviteHandler(storeWith(null));
      const error = await rejection(handle(context({ group_id: groupId })));
      expect(error.code).toBe("INVALID_PAYLOAD");
      expect(error.field).toBe("group_id");
    },
  );
});
