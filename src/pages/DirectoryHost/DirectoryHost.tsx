import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AboutDialog,
  CategoryList,
  DirectorySkeleton,
  EmptyDirectory,
  EmptyState,
  ExpandCollapseAll,
  Footer,
  GroupDetail,
  LoadError,
  PageHeader,
  SearchHeader,
  StaleNotice,
} from "@/components";
import { useAccordionState } from "@/hooks/accordion";
import { useDirectoryFilters, type DirectoryFilters } from "@/hooks/directoryFilters";
import { useGroups } from "@/hooks/groups";
import { useReport } from "@/hooks/report";
import { useSuggest } from "@/hooks/suggest";
import { usePrefersReducedMotion } from "@/hooks/reducedMotion";
import { createGroupFilter } from "@/utils/filterGroups";
import { groupByCategory } from "@/utils/groupByCategory";
import type { Group } from "@/types/domain";

interface DirectoryListProps {
  groups: Group[];
  directoryFilters: DirectoryFilters;
  onSuggest: () => void;
}

function DirectoryList({ groups, directoryFilters, onSuggest }: DirectoryListProps) {
  const { t } = useTranslation();
  const { query, filters, isFiltering } = directoryFilters;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = groups.find((group) => group.id === selectedId) ?? null;
  const { openReport } = useReport();
  const now = new Date();
  const applyFilters = useMemo(() => createGroupFilter(groups), [groups]);
  const matches = applyFilters(query, filters);
  const categories = groupByCategory(matches);
  const accordion = useAccordionState(
    categories.map(({ category }) => category.id),
    { key: JSON.stringify([query.trim(), filters]), open: isFiltering },
  );

  return (
    <>
      <div className='flex flex-wrap items-center justify-between gap-x-2'>
        <p aria-live='polite' className='text-[13px] text-muted-foreground'>
          {t("directory.results", { count: matches.length })}
        </p>
        <ExpandCollapseAll
          visibleCount={categories.length}
          allOpen={accordion.allOpen}
          onToggle={accordion.toggleAll}
        />
      </div>
      {categories.length === 0 && <EmptyState onSuggest={onSuggest} />}
      <CategoryList
        categories={categories}
        openIds={accordion.openIds}
        onOpenChange={accordion.setOpenIds}
        now={now}
        onSelect={(group) => setSelectedId(group.id)}
      />
      <GroupDetail
        group={selected}
        now={now}
        onClose={() => setSelectedId(null)}
        onReport={openReport}
      />
    </>
  );
}

export function DirectoryHost() {
  const state = useGroups();
  const directoryFilters = useDirectoryFilters();
  const reducedMotion = usePrefersReducedMotion();
  const hasData =
    state.status === "ready" || state.status === "refreshing" || state.status === "stale";
  const isEmptyDirectory = hasData && state.groups.length === 0;
  const retry = () => void state.retry();
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const openAbout = () => setIsAboutOpen(true);
  const { openSuggest: onSuggest } = useSuggest();
  const { openReportPicker } = useReport();

  return (
    <div
      data-reduced-motion={reducedMotion ? "true" : undefined}
      className='mx-auto flex min-h-svh max-w-240 flex-col'
    >
      <PageHeader onOpenAbout={openAbout} onSuggest={onSuggest} />
      <main className='flex-1'>
        <SearchHeader
          query={directoryFilters.query}
          onQueryChange={directoryFilters.setQuery}
          filters={directoryFilters.filters}
          onToggleKind={directoryFilters.toggleKind}
          onToggleAvailability={directoryFilters.toggleAvailability}
          onToggleOwnership={directoryFilters.toggleOwnership}
          onReset={directoryFilters.reset}
          isFiltering={directoryFilters.isFiltering}
          disabled={!hasData || isEmptyDirectory}
        />
        <div className='space-y-4 p-4 md:px-6'>
          {state.status === "loading" && <DirectorySkeleton />}
          {state.status === "failed" && <LoadError onRetry={retry} />}
          {state.status === "stale" && <StaleNotice onRetry={retry} />}
          {isEmptyDirectory && <EmptyDirectory />}
          {hasData && !isEmptyDirectory && (
            <DirectoryList
              groups={state.groups}
              directoryFilters={directoryFilters}
              onSuggest={onSuggest}
            />
          )}
        </div>
      </main>
      <Footer onOpenAbout={openAbout} onSuggest={onSuggest} onRequest={openReportPicker} />
      <AboutDialog open={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
    </div>
  );
}
