import { BadgeCheck, CircleHelp, Megaphone, X, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/components/commons/StatusBadge/StatusBadge";
import { ResponsiveModal } from "@/components/features/ResponsiveModal/ResponsiveModal";
import { Button } from "@/components/ui/button";

interface LegendTermProps {
  icon?: LucideIcon;
  label: string;
}

function LegendTerm({ icon: Icon, label }: LegendTermProps) {
  return (
    <span className='inline-flex items-center gap-1'>
      {Icon && <Icon size={12} aria-hidden='true' />}
      {label}
    </span>
  );
}

const STATUSES = ["active", "full", "link_broken"] as const;

export function LegendButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type='button'
        variant='ghost'
        aria-label={t("tips.legend")}
        aria-haspopup='dialog'
        onClick={() => setOpen(true)}
        className='size-11 shrink-0'
      >
        <CircleHelp size={20} aria-hidden='true' />
      </Button>
      <ResponsiveModal open={open} onOpenChange={setOpen}>
        {({ Title, Description, Close }) => (
          <div className='flex flex-col gap-4 overflow-y-auto p-4 sm:p-5'>
            <div className='flex items-start justify-between gap-2'>
              <Title>{t("tips.legend")}</Title>
              <Close>
                <X size={20} aria-hidden='true' />
                <span className='sr-only'>{t("tips.close")}</span>
              </Close>
            </div>
            <Description className='sr-only'>{t("tips.description")}</Description>
            <dl className='space-y-3 text-sm leading-5'>
              {STATUSES.map((status) => (
                <div key={status}>
                  <dt>
                    <StatusBadge status={status} />
                  </dt>
                  <dd className='mt-1 text-muted-foreground'>{t(`tips.status.${status}`)}</dd>
                </div>
              ))}
              <div>
                <dt className='font-semibold'>
                  <LegendTerm icon={BadgeCheck} label={t("badge.official")} />
                </dt>
                <dd className='text-muted-foreground'>{t("tips.ownership.official")}</dd>
              </div>
              <div>
                <dt className='font-semibold'>
                  <LegendTerm label={t("badge.thirdParty")} />
                </dt>
                <dd className='text-muted-foreground'>{t("tips.ownership.thirdParty")}</dd>
              </div>
              <div>
                <dt className='font-semibold'>
                  <LegendTerm icon={Megaphone} label={t("chip.channel")} />
                </dt>
                <dd className='text-muted-foreground'>{t("tips.channel")}</dd>
              </div>
            </dl>
          </div>
        )}
      </ResponsiveModal>
    </>
  );
}
