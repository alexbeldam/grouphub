import { Folder } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/components/commons/StatusBadge/StatusBadge";
import type { AdminReportGroup } from "@/types/domain";

interface ReportGroupSectionProps {
  entry: AdminReportGroup;
  children: ReactNode;
}

const chipClass =
  "inline-flex h-5.5 shrink-0 items-center gap-1 rounded-full border border-border-strong px-2 text-xs font-medium text-foreground";

export function ReportGroupSection({ entry, children }: ReportGroupSectionProps) {
  const { t } = useTranslation();
  const { group, reports } = entry;

  return (
    <section className='mb-4 flex break-inside-avoid flex-col gap-2'>
      <header className='flex flex-col gap-1.5 px-0.5'>
        <div className='flex flex-wrap items-center gap-2'>
          <h2 className='text-[15px] font-semibold wrap-break-word text-pretty'>{group.name}</h2>
          <StatusBadge status={group.status} />
        </div>
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground'>
          <span className={chipClass}>
            {t(group.kind === "channel" ? "chip.channel" : "chip.group")}
          </span>
          <span className='flex items-center gap-1.5'>
            <Folder size={14} aria-hidden='true' className='shrink-0' />
            <span className='truncate'>{group.categoryName}</span>
          </span>
          <span>{t("admin.reports.siblings", { count: reports.length })}</span>
        </div>
      </header>
      <ul className='flex flex-col gap-3'>{children}</ul>
    </section>
  );
}
