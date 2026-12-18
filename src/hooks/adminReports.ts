import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useExpiryWatch } from "@/hooks/adminGroups";
import { ADMIN_COUNTS_QUERY_KEY, type PendingCounts } from "@/services/adminCounts";
import { ADMIN_REPORTS_QUERY_KEY, fetchPendingReports } from "@/services/adminReports";
import type { AdminReport, AdminReportTarget } from "@/types/domain";

export type GroupChange = Partial<Pick<AdminReportTarget, "status" | "inviteCode">>;

export function useAdminReports(onSessionExpired: () => void) {
  const query = useQuery<AdminReport[]>({
    queryKey: ADMIN_REPORTS_QUERY_KEY,
    queryFn: fetchPendingReports,
    placeholderData: keepPreviousData,
  });
  useExpiryWatch(query.error, onSessionExpired);
  return query;
}

export interface ReportCache {
  removeReport: (reportId: string, change?: GroupChange) => void;
  changeGroup: (groupId: string, change: GroupChange) => void;
}

export function useReportCache(): ReportCache {
  const queryClient = useQueryClient();

  const changeGroup = useCallback(
    (groupId: string, change: GroupChange) => {
      queryClient.setQueryData<AdminReport[]>(ADMIN_REPORTS_QUERY_KEY, (current) =>
        current?.map((report) =>
          report.group.id === groupId
            ? { ...report, group: { ...report.group, ...change } }
            : report,
        ),
      );
    },
    [queryClient],
  );

  const removeReport = useCallback(
    (reportId: string, change?: GroupChange) => {
      const current = queryClient.getQueryData<AdminReport[]>(ADMIN_REPORTS_QUERY_KEY);
      const groupId = current?.find(({ id }) => id === reportId)?.group.id;
      queryClient.setQueryData<AdminReport[]>(ADMIN_REPORTS_QUERY_KEY, (reports) =>
        reports?.filter(({ id }) => id !== reportId),
      );
      if (groupId !== undefined && change !== undefined) {
        changeGroup(groupId, change);
      }
      queryClient.setQueryData<PendingCounts>(
        ADMIN_COUNTS_QUERY_KEY,
        (counts) => counts && { ...counts, reports: Math.max(0, counts.reports - 1) },
      );
      void queryClient.invalidateQueries({ queryKey: ADMIN_COUNTS_QUERY_KEY });
    },
    [queryClient, changeGroup],
  );

  return { removeReport, changeGroup };
}
