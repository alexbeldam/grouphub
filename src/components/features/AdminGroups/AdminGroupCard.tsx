import { BadgeCheck, ChevronRight, Folder, Megaphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/components/commons/StatusBadge/StatusBadge";
import type { AdminGroup } from "@/types/domain";
import { cn } from "@/utils/cn";

interface AdminGroupCardProps {
  group: AdminGroup;
  onSelect: (group: AdminGroup) => void;
}

export function AdminGroupCard({ group, onSelect }: AdminGroupCardProps) {
  const { t } = useTranslation();

  return (
    <li>
      <button
        type='button'
        onClick={() => onSelect(group)}
        className={cn(
          "flex min-h-18 w-full items-center gap-2 rounded-lg border bg-card p-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-secondary",
          group.status === "soft_deleted" ? "border-dashed border-border-strong" : "border-border",
        )}
      >
        <span className='flex min-w-0 flex-1 flex-col gap-2'>
          <span className='flex items-start gap-2'>
            <span className='line-clamp-2 min-w-0 flex-1 text-[15px] leading-5 font-medium wrap-break-word text-foreground'>
              {group.name}
            </span>
            <StatusBadge status={group.status} className='shrink-0' />
          </span>
          <span className='flex items-center gap-1.5 text-[13px] text-muted-foreground'>
            {group.kind === "channel" ? (
              <span className='inline-flex h-5.5 shrink-0 items-center gap-1 rounded-full border border-border-strong px-2 text-xs font-medium text-foreground'>
                <Megaphone size={12} aria-hidden='true' />
                {t("chip.channel")}
              </span>
            ) : null}
            {group.is_official ? (
              <span className='inline-flex h-5.5 shrink-0 items-center gap-1 rounded-full border border-border-strong px-2 text-xs font-medium text-foreground'>
                <BadgeCheck size={12} aria-hidden='true' />
                {t("badge.official")}
              </span>
            ) : null}
            <Folder size={14} aria-hidden='true' className='shrink-0' />
            <span className='truncate'>{group.categories.name}</span>
          </span>
        </span>
        <ChevronRight size={20} aria-hidden='true' className='shrink-0 text-muted-foreground' />
      </button>
    </li>
  );
}
