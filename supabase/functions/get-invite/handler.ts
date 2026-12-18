import type { GroupStatus, ListingKind } from "../_shared/domain.ts";
import type { EndpointResult, RequestContext } from "../_shared/endpoint.ts";
import { ApiError } from "../_shared/error-codes.ts";
import { inviteUrlFor } from "../_shared/invite-code.ts";
import { isUuid } from "../_shared/validation.ts";

export interface InviteTarget {
  kind: ListingKind;
  status: GroupStatus;
  inviteCode: string;
}

export interface InviteStore {
  findInviteTarget(groupId: string): Promise<InviteTarget | null>;
}

export function createGetInviteHandler(
  store: InviteStore,
): (context: RequestContext) => Promise<EndpointResult> {
  return async ({ body }) => {
    const groupId = body["group_id"];
    if (!isUuid(groupId)) {
      throw new ApiError("INVALID_PAYLOAD", "group_id");
    }

    const target = await store.findInviteTarget(groupId);
    if (target === null || target.status !== "active") {
      throw new ApiError("GROUP_NOT_AVAILABLE");
    }

    return {
      status: 200,
      body: { invite_url: inviteUrlFor(target.kind, target.inviteCode) },
    };
  };
}
