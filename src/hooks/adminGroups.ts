import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AdminSessionExpiredError } from "@/services/adminCounts";
import {
  ADMIN_CATEGORIES_QUERY_KEY,
  ADMIN_GROUPS_QUERY_KEY,
  AdminActionError,
  createGroup,
  fetchAdminCategories,
  fetchAdminGroups,
  fetchExportSnapshot,
  updateGroup,
  type AdminActionCode,
  type AdminGroupInput,
} from "@/services/adminGroups";
import type { AdminGroup } from "@/types/domain";
import { buildExportPayload, exportFileName } from "@/utils/adminExport";
import { downloadJson } from "@/utils/downloadJson";
import type { NamedCategory } from "@/utils/slugify";

export function codeOf(error: unknown): AdminActionCode {
  return error instanceof AdminActionError ? error.code : "INTERNAL_ERROR";
}

export function useExpiryWatch(error: unknown, onSessionExpired: () => void): void {
  useEffect(() => {
    if (error instanceof AdminSessionExpiredError) {
      onSessionExpired();
    }
  }, [error, onSessionExpired]);
}

export interface SaveGroupRequest {
  groupId: string | null;
  input: AdminGroupInput;
}

export function useAdminGroups(onSessionExpired: () => void) {
  const query = useQuery<AdminGroup[]>({
    queryKey: ADMIN_GROUPS_QUERY_KEY,
    queryFn: fetchAdminGroups,
    placeholderData: keepPreviousData,
  });
  useExpiryWatch(query.error, onSessionExpired);
  return query;
}

export function useAdminCategories() {
  return useQuery<NamedCategory[]>({
    queryKey: ADMIN_CATEGORIES_QUERY_KEY,
    queryFn: fetchAdminCategories,
  });
}

export function useSaveGroup(onSessionExpired: () => void) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({ groupId, input }: SaveGroupRequest) => {
      if (groupId === null) {
        await createGroup(input);
        return;
      }
      await updateGroup(groupId, input);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_GROUPS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ADMIN_CATEGORIES_QUERY_KEY }),
      ]);
    },
  });
  useExpiryWatch(mutation.error, onSessionExpired);
  return mutation;
}

export function useExportGroups(onSessionExpired: () => void) {
  const mutation = useMutation({
    mutationFn: async () => {
      const snapshot = await fetchExportSnapshot();
      const now = new Date();
      const fileName = exportFileName(now);
      downloadJson(fileName, buildExportPayload(now, snapshot.categories, snapshot.groups));
      return fileName;
    },
  });
  useExpiryWatch(mutation.error, onSessionExpired);
  return mutation;
}
