import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistedClient, Persister } from "@tanstack/react-query-persist-client";
import { GROUPS_QUERY_KEY } from "@/services/groups";
import { isGroupList } from "@/utils/isGroupList";

export const GROUPS_CACHE_KEY = "ufmgrupos:groups:v1";

const WRITE_THROTTLE_MS = 250;

function isGroupsQuery(queryKey: readonly unknown[]): boolean {
  return queryKey.length === GROUPS_QUERY_KEY.length && queryKey[0] === GROUPS_QUERY_KEY[0];
}

function isValidGroupsCache(value: unknown): value is PersistedClient {
  if (typeof value !== "object" || value === null || !("clientState" in value)) {
    return false;
  }

  const { clientState } = value;

  if (
    typeof clientState !== "object" ||
    clientState === null ||
    !("queries" in clientState) ||
    !Array.isArray(clientState.queries) ||
    !("mutations" in clientState) ||
    !Array.isArray(clientState.mutations)
  ) {
    return false;
  }

  return (
    clientState.mutations.length === 0 &&
    clientState.queries.every(
      (query: PersistedClient["clientState"]["queries"][number]) =>
        isGroupsQuery(query.queryKey) && isGroupList(query.state.data),
    )
  );
}

export function createGroupsPersister(storage: Storage): Persister {
  const storagePersister = createAsyncStoragePersister({
    storage,
    key: GROUPS_CACHE_KEY,
    throttleTime: WRITE_THROTTLE_MS,
  });

  return {
    ...storagePersister,
    restoreClient: async () => {
      try {
        const restored: unknown = await storagePersister.restoreClient();

        if (isValidGroupsCache(restored)) {
          return restored;
        }
      } catch {
        // Corrupt JSON is expected input from sessionStorage: discard it below.
      }

      storage.removeItem(GROUPS_CACHE_KEY);
      return undefined;
    },
  };
}
