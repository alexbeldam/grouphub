import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useExpiryWatch } from "@/hooks/adminGroups";
import { ADMIN_COUNTS_QUERY_KEY, type PendingCounts } from "@/services/adminCounts";
import { ADMIN_SUBMISSIONS_QUERY_KEY, fetchPendingSubmissions } from "@/services/adminSubmissions";
import type { AdminSubmission } from "@/types/domain";

export function useAdminSubmissions(onSessionExpired: () => void) {
  const query = useQuery<AdminSubmission[]>({
    queryKey: ADMIN_SUBMISSIONS_QUERY_KEY,
    queryFn: fetchPendingSubmissions,
    placeholderData: keepPreviousData,
  });
  useExpiryWatch(query.error, onSessionExpired);
  return query;
}

export function useRemoveSubmission(): (submissionId: string) => void {
  const queryClient = useQueryClient();

  return useCallback(
    (submissionId) => {
      queryClient.setQueryData<AdminSubmission[]>(ADMIN_SUBMISSIONS_QUERY_KEY, (current) =>
        current?.filter(({ id }) => id !== submissionId),
      );
      queryClient.setQueryData<PendingCounts>(
        ADMIN_COUNTS_QUERY_KEY,
        (current) => current && { ...current, submissions: Math.max(0, current.submissions - 1) },
      );
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUNTS_QUERY_KEY });
    },
    [queryClient],
  );
}
