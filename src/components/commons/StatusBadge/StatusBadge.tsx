import { CircleAlert, CircleCheck, Link2Off, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { GroupStatus } from "@/types/domain";
import { cn } from "@/utils/cn";

interface StatusPresentation {
  icon: LucideIcon;
  className: string;
}

const STATUS_PRESENTATION: Record<GroupStatus, StatusPresentation> = {
  active: {
    icon: CircleCheck,
    className: "border-status-success/35 bg-status-success/14 text-status-success",
  },
  full: {
    icon: CircleAlert,
    className: "border-status-warning/35 bg-status-warning/14 text-status-warning",
  },
  link_broken: {
    icon: Link2Off,
    className: "border-dashed border-status-danger/35 bg-status-danger/14 text-status-danger",
  },
};

interface StatusBadgeProps {
  status: GroupStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { t } = useTranslation();
  const { icon: Icon, className: tone } = STATUS_PRESENTATION[status];

  return (
    <span
      className={cn(
        "inline-flex h-5.5 items-center gap-1 rounded-full border px-2 text-xs font-medium whitespace-nowrap",
        tone,
        className,
      )}
    >
      <Icon size={12} aria-hidden='true' />
      {t(`status.${status}`)}
    </span>
  );
}
