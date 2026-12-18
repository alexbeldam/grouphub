import { useTranslation } from "react-i18next";
import { FilterPill } from "@/components/commons/FilterPill/FilterPill";
import { ScrollableBar } from "@/components/commons/ScrollableBar/ScrollableBar";
import { ADMIN_GROUP_STATUSES, GROUP_KINDS } from "@/types/domain";
import type { AdminGroupFilters } from "@/utils/adminGroupFilters";

function Separator() {
  return <span aria-hidden='true' className='mx-1 h-5 w-px shrink-0 bg-border' />;
}

interface AdminGroupFilterBarProps {
  filters: AdminGroupFilters;
  onChange: (filters: AdminGroupFilters) => void;
}

export function AdminGroupFilterBar({ filters, onChange }: AdminGroupFilterBarProps) {
  const { t } = useTranslation();
  const showFull = filters.kind !== "channel";
  const statuses = ADMIN_GROUP_STATUSES.filter((status) => showFull || status !== "full");

  return (
    <ScrollableBar contentKey={String(showFull)}>
      <div
        role='group'
        aria-label={t("admin.groups.filters.status")}
        className='flex items-center gap-2'
      >
        <FilterPill
          label={t("admin.groups.filters.all")}
          selected={filters.status === null}
          onPress={() => onChange({ ...filters, status: null })}
        />
        {statuses.map((status) => (
          <FilterPill
            key={status}
            label={t(`admin.groups.filters.${status}`)}
            selected={filters.status === status}
            onPress={() =>
              onChange({ ...filters, status: filters.status === status ? null : status })
            }
          />
        ))}
      </div>
      <Separator />
      <div
        role='group'
        aria-label={t("admin.groups.filters.kind")}
        className='flex items-center gap-2'
      >
        {GROUP_KINDS.map((kind) => (
          <FilterPill
            key={kind}
            label={t(`admin.groups.filters.${kind}`)}
            selected={filters.kind === kind}
            onPress={() =>
              onChange({
                ...filters,
                kind: filters.kind === kind ? null : kind,
                status: kind === "channel" && filters.status === "full" ? null : filters.status,
              })
            }
          />
        ))}
      </div>
      <Separator />
      <FilterPill
        label={t("admin.groups.filters.official")}
        selected={filters.official === true}
        onPress={() => onChange({ ...filters, official: filters.official === true ? null : true })}
      />
    </ScrollableBar>
  );
}
