import { Plus, RotateCcw, Search, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AdminGroupCard } from "@/components/features/AdminGroups/AdminGroupCard";
import { AdminGroupFilterBar } from "@/components/features/AdminGroups/AdminGroupFilters";
import { ExportGroupsButton } from "@/components/features/AdminGroups/ExportGroupsButton";
import { AdminGroupEditor } from "@/components/features/AdminGroupEditor/AdminGroupEditor";
import { SearchInput } from "@/components/features/SearchHeader/SearchInput";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminCategories, useAdminGroups } from "@/hooks/adminGroups";
import type { AdminGroup } from "@/types/domain";
import {
  EMPTY_ADMIN_FILTERS,
  filterAdminGroups,
  hasActiveAdminFilters,
} from "@/utils/adminGroupFilters";

type EditorTarget = { mode: "closed" } | { mode: "create" } | { mode: "edit"; group: AdminGroup };

interface AdminGroupsProps {
  onSessionExpired: () => void;
}

function GroupsSkeleton() {
  return (
    <ul aria-busy='true' className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
      {[0, 1, 2].map((index) => (
        <li key={index}>
          <Skeleton className='h-18 w-full rounded-lg' />
        </li>
      ))}
    </ul>
  );
}

export function AdminGroups({ onSessionExpired }: AdminGroupsProps) {
  const { t } = useTranslation();
  const groups = useAdminGroups(onSessionExpired);
  const categories = useAdminCategories();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(EMPTY_ADMIN_FILTERS);
  const [editor, setEditor] = useState<EditorTarget>({ mode: "closed" });
  const visible = useMemo(
    () => filterAdminGroups(groups.data ?? [], query, filters),
    [groups.data, query, filters],
  );
  const isNarrowed = query.trim() !== "" || hasActiveAdminFilters(filters);

  const resetNarrowing = () => {
    setQuery("");
    setFilters(EMPTY_ADMIN_FILTERS);
  };

  return (
    <section className='flex w-full flex-col gap-3'>
      <div className='sticky -top-4 z-5 -mx-4 -mt-4 flex flex-col gap-1 bg-background px-4 pt-4 md:-top-6 md:-mx-6 md:-mt-6 md:px-6 md:pt-6'>
        <div className='flex gap-2'>
          <div className='min-w-0 flex-1'>
            <SearchInput
              query={query}
              onQueryChange={setQuery}
              disabled={groups.data === undefined}
              inputRef={null}
            />
          </div>
          <Button
            type='button'
            className='size-11 shrink-0'
            aria-label={t("admin.groups.new")}
            onClick={() => setEditor({ mode: "create" })}
          >
            <Plus size={20} aria-hidden='true' />
          </Button>
        </div>
        <AdminGroupFilterBar filters={filters} onChange={setFilters} />
      </div>
      {groups.data === undefined ? null : (
        <div className='flex flex-wrap items-center justify-between gap-x-2'>
          <p aria-live='polite' className='text-[13px] text-muted-foreground'>
            {t("admin.groups.count", { count: visible.length })}
          </p>
          <ExportGroupsButton onSessionExpired={onSessionExpired} />
        </div>
      )}
      {groups.isPending ? <GroupsSkeleton /> : null}
      {groups.isError && groups.data === undefined ? (
        <div
          role='alert'
          className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'
        >
          <WifiOff size={28} aria-hidden='true' className='text-muted-foreground' />
          <p className='text-lg font-semibold'>{t("admin.groups.loadError.title")}</p>
          <p className='max-w-prose text-sm text-muted-foreground'>
            {t("admin.groups.loadError.body")}
          </p>
          <Button
            type='button'
            onClick={() => void groups.refetch()}
            className='h-11 gap-2 px-4.5 font-semibold'
          >
            <RotateCcw size={16} aria-hidden='true' />
            {t("admin.groups.loadError.retry")}
          </Button>
        </div>
      ) : null}
      {groups.data !== undefined && visible.length === 0 ? (
        <div className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'>
          <Search size={28} aria-hidden='true' className='text-muted-foreground' />
          <h2 className='text-lg font-semibold'>{t("admin.groups.empty.title")}</h2>
          <p className='max-w-prose text-sm text-muted-foreground'>
            {t("admin.groups.empty.body")}
          </p>
          {isNarrowed ? (
            <Button
              type='button'
              variant='secondary'
              onClick={resetNarrowing}
              className='h-11 px-4.5 font-semibold'
            >
              {t("admin.groups.empty.reset")}
            </Button>
          ) : null}
        </div>
      ) : null}
      {visible.length > 0 ? (
        <ul className='grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3'>
          {visible.map((group) => (
            <AdminGroupCard
              key={group.id}
              group={group}
              onSelect={(selected) => setEditor({ mode: "edit", group: selected })}
            />
          ))}
        </ul>
      ) : null}
      <AdminGroupEditor
        open={editor.mode !== "closed"}
        group={editor.mode === "edit" ? editor.group : null}
        categories={categories.data ?? []}
        onClose={() => setEditor({ mode: "closed" })}
        onSessionExpired={onSessionExpired}
      />
    </section>
  );
}
