import { useIsRestoring, useQuery } from "@tanstack/react-query";
import { fetchGroups, GROUPS_QUERY_KEY } from "@/services/groups";
import type { Group } from "@/types/domain";

export type GroupsState =
  | { status: "loading" }
  | { status: "ready"; groups: Group[] }
  | { status: "refreshing"; groups: Group[] }
  | { status: "stale"; groups: Group[]; error: Error }
  | { status: "failed"; error: Error };

export type GroupsResult = GroupsState & { retry: () => Promise<unknown> };

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error("Unknown error");
}

export function useGroups(): GroupsResult {
  const isRestoring = useIsRestoring();
  const query = useQuery({
    queryKey: GROUPS_QUERY_KEY,
    queryFn: fetchGroups,
    enabled: !isRestoring,
  });
  const retry = () => query.refetch();

  if (query.data && query.isError) {
    return { status: "stale", groups: query.data, error: toError(query.error), retry };
  }

  if (query.data && query.isFetching) {
    return { status: "refreshing", groups: query.data, retry };
  }

  if (query.data) {
    return { status: "ready", groups: query.data, retry };
  }

  if (query.isError) {
    return { status: "failed", error: toError(query.error), retry };
  }

  return { status: "loading", retry };
}
