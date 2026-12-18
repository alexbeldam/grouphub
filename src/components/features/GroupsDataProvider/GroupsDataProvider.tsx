import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useState, type ReactNode } from "react";
import { createGroupsPersister } from "@/services/groupsPersister";
import { GROUPS_QUERY_KEY } from "@/services/groups";

export const GROUPS_STALE_TIME_MS = 180_000;
const SESSION_MAX_AGE_MS = 86_400_000;

interface GroupsDataProviderProps {
  children: ReactNode;
}

function createGroupsQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: GROUPS_STALE_TIME_MS,
        gcTime: SESSION_MAX_AGE_MS,
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function GroupsDataProvider({ children }: GroupsDataProviderProps) {
  const [queryClient] = useState(createGroupsQueryClient);
  const [persister] = useState(() => createGroupsPersister(window.sessionStorage));

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: SESSION_MAX_AGE_MS,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.queryKey[0] === GROUPS_QUERY_KEY[0] && query.state.status === "success",
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
