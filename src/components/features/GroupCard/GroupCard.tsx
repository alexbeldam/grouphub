import { BadgeCheck, Megaphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/components/commons/StatusBadge/StatusBadge";
import { cn } from "@/utils/cn";
import { isNew } from "@/utils/isNew";
import type { Group } from "@/types/domain";

const CHIP_BASE =
  "inline-flex h-5.5 items-center gap-1 rounded-full border px-2 text-xs font-medium whitespace-nowrap";

interface GroupCardProps {
  group: Group;
  now: Date;
  onSelect: (group: Group) => void;
}

export function GroupCard({ group, now, onSelect }: GroupCardProps) {
  const { t } = useTranslation();
  const isChannel = group.kind === "channel";
  const hasSecondLine = isChannel || isNew(group, now) || Boolean(group.description);

  return (
    <li
      className={cn(
        "relative not-first:before:absolute not-first:before:inset-x-3 not-first:before:top-0 not-first:before:h-px not-first:before:bg-border",
        "hover:before:bg-transparent focus-within:before:bg-transparent",
        "[&:hover+li]:before:bg-transparent [&:focus-within+li]:before:bg-transparent",
      )}
    >
      <button
        type='button'
        onClick={() => onSelect(group)}
        className='relative min-h-16 w-full rounded-lg px-3 py-2.5 text-left transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-secondary'
      >
        <span className='flex items-start gap-2'>
          <span className='min-w-0 flex-1 text-[15px] leading-5 font-medium wrap-break-word text-pretty text-foreground'>
            {group.name}
          </span>
          {group.is_official && (
            <span className='mt-0.5 shrink-0 text-primary dark:text-accent-foreground'>
              <BadgeCheck size={16} aria-hidden='true' />
              <span className='sr-only'>{t("badge.official")}</span>
            </span>
          )}
          <StatusBadge status={group.status} className='shrink-0' />
        </span>
        {hasSecondLine && (
          <span className='mt-1 flex items-center gap-1.5'>
            {isChannel && (
              <span className={cn(CHIP_BASE, "shrink-0 border-border-strong text-foreground")}>
                <Megaphone size={12} aria-hidden='true' />
                {t("chip.channel")}
              </span>
            )}
            {isNew(group, now) && (
              <span
                className={cn(
                  CHIP_BASE,
                  "shrink-0 border-accent-foreground/40 bg-accent text-accent-foreground",
                )}
              >
                {t("chip.new")}
              </span>
            )}
            {group.description && (
              <span className='min-w-0 max-w-prose flex-1 truncate text-[13px] leading-4.5 text-muted-foreground'>
                {group.description}
              </span>
            )}
          </span>
        )}
      </button>
    </li>
  );
}
