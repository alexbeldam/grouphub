import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useExpiryWatch } from "@/hooks/adminGroups";
import {
  deleteCategory,
  fetchAdminCategoryList,
  moveCategory,
  renameCategory,
  type MoveDirection,
} from "@/services/adminCategories";
import { ADMIN_CATEGORIES_QUERY_KEY, ADMIN_CATEGORY_LIST_QUERY_KEY } from "@/services/adminGroups";
import type { AdminCategory } from "@/types/domain";

export interface RenameCategoryRequest {
  categoryId: string;
  name: string;
}

export interface MoveCategoryRequest {
  categoryId: string;
  direction: MoveDirection;
}

export function useAdminCategoryList(onSessionExpired: () => void) {
  const query = useQuery<AdminCategory[]>({
    queryKey: ADMIN_CATEGORY_LIST_QUERY_KEY,
    queryFn: fetchAdminCategoryList,
    placeholderData: keepPreviousData,
  });
  useExpiryWatch(query.error, onSessionExpired);
  return query;
}

function useRefetchOnSettle() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ADMIN_CATEGORIES_QUERY_KEY });
}

export function useRenameCategory(onSessionExpired: () => void) {
  const refetch = useRefetchOnSettle();
  const mutation = useMutation({
    mutationFn: ({ categoryId, name }: RenameCategoryRequest) => renameCategory(categoryId, name),
    onSettled: refetch,
  });
  useExpiryWatch(mutation.error, onSessionExpired);
  return mutation;
}

export function useMoveCategory(onSessionExpired: () => void) {
  const refetch = useRefetchOnSettle();
  const mutation = useMutation({
    mutationFn: ({ categoryId, direction }: MoveCategoryRequest) =>
      moveCategory(categoryId, direction),
    onSettled: refetch,
  });
  useExpiryWatch(mutation.error, onSessionExpired);
  return mutation;
}

export function useDeleteCategory(onSessionExpired: () => void) {
  const refetch = useRefetchOnSettle();
  const mutation = useMutation({
    mutationFn: (categoryId: string) => deleteCategory(categoryId),
    onSettled: refetch,
  });
  useExpiryWatch(mutation.error, onSessionExpired);
  return mutation;
}
