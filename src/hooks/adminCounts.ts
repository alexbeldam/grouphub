import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  ADMIN_COUNTS_QUERY_KEY,
  AdminSessionExpiredError,
  fetchPendingCounts,
  type PendingCounts,
} from "@/services/adminCounts";

export const ADMIN_COUNTS_REFRESH_MS = 60_000;

export interface AdminCountsResult {
  counts: PendingCounts | undefined;
  isRefreshing: boolean;
}

export function useAdminCounts(onSessionExpired: () => void): AdminCountsResult {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ADMIN_COUNTS_QUERY_KEY,
    queryFn: fetchPendingCounts,
    refetchInterval: ADMIN_COUNTS_REFRESH_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    const refetchOnFocus = () => {
      void refetch({ cancelRefetch: false });
    };

    window.addEventListener("focus", refetchOnFocus);
    return () => window.removeEventListener("focus", refetchOnFocus);
  }, [refetch]);

  useEffect(() => {
    if (error instanceof AdminSessionExpiredError) {
      onSessionExpired();
    }
  }, [error, onSessionExpired]);

  return { counts: data, isRefreshing: isFetching && data !== undefined };
}
