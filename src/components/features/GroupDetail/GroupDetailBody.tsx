import {
  BadgeCheck,
  Calendar,
  CircleAlert,
  ExternalLink,
  Flag,
  Folder,
  Link2Off,
  LoaderCircle,
  Megaphone,
  Plus,
  RotateCcw,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { InfoTip } from "@/components/commons/InfoTip/InfoTip";
import { StatusBadge } from "@/components/commons/StatusBadge/StatusBadge";
import type { ModalParts } from "@/components/features/ResponsiveModal/ResponsiveModal";
import { Turnstile, type TurnstileHandle } from "@/components/features/Turnstile/Turnstile";
import { Button } from "@/components/ui/button";
import { useJoinInvite } from "@/hooks/invite";
import type { ReportPreset } from "@/hooks/report";
import { inviteErrorKey } from "@/services/invite";
import type { Group } from "@/types/domain";
import { cn } from "@/utils/cn";
import { isNew } from "@/utils/isNew";

const CHIP =
  "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[13px] font-medium whitespace-nowrap";
const NOTICE = "flex items-start gap-2 rounded-lg border p-3 text-[13px] leading-4.5";
const ACTION = "h-11 w-full gap-2 px-4.5 font-semibold";

const dateFormat = new Intl.DateTimeFormat("pt-BR");

interface GroupDetailBodyProps {
  group: Group;
  now: Date;
  parts: ModalParts;
  onReport: (preset?: ReportPreset) => void;
}

interface ReportActionProps {
  icon: LucideIcon;
  label: string;
  variant: "default" | "secondary" | "outline";
  onClick: () => void;
}

function ReportAction({ icon: Icon, label, variant, onClick }: ReportActionProps) {
  return (
    <Button type='button' variant={variant} onClick={onClick} className={ACTION}>
      <Icon size={16} aria-hidden='true' />
      {label}
    </Button>
  );
}

export function GroupDetailBody({ group, now, parts, onReport }: GroupDetailBodyProps) {
  const { Title, Description, Close } = parts;
  const { t } = useTranslation();
  const turnstile = useRef<TurnstileHandle>(null);
  const isActive = group.status === "active";
  const isChannel = group.kind === "channel";
  const { state, join, reset } = useJoinInvite({
    groupId: group.id,
    getToken: () => turnstile.current?.getToken() ?? Promise.reject(new Error("turnstile missing")),
  });
  const isLoading = state.status === "loading";
  const failure = state.status === "error" ? state.reason : isLoading ? state.previous : undefined;
  const isUnavailable = failure === "GROUP_NOT_AVAILABLE";
  const canRetry = failure !== undefined && !isUnavailable;
  const ownershipTerm = t(group.is_official ? "badge.official" : "badge.thirdParty");
  const ownershipTip = group.is_official ? "tips.ownership.official" : "tips.ownership.thirdParty";
  const idleLabel = t(isChannel ? "detail.follow" : "detail.join");
  const primaryLabel = isLoading ? t("detail.opening") : canRetry ? t("detail.retry") : idleLabel;

  return (
    <div className='flex flex-col gap-4 overflow-y-auto p-4 sm:p-5'>
      <div className='flex items-start gap-2'>
        <div className='min-w-0 flex-1 space-y-2'>
          <Title>{group.name}</Title>
          <div className='flex flex-wrap items-center gap-1.5'>
            {group.is_official ? (
              <span
                className={cn(CHIP, "border-accent-foreground/40 bg-accent text-accent-foreground")}
              >
                <BadgeCheck size={12} aria-hidden='true' />
                {t("badge.official")}
              </span>
            ) : (
              <span className={cn(CHIP, "border-border-strong text-foreground")}>
                {t("badge.thirdParty")}
              </span>
            )}
            <InfoTip term={ownershipTerm}>{t(ownershipTip)}</InfoTip>
            {isChannel && (
              <>
                <span className={cn(CHIP, "border-border-strong text-foreground")}>
                  <Megaphone size={12} aria-hidden='true' />
                  {t("chip.channel")}
                </span>
                <InfoTip term={t("chip.channel")}>{t("tips.channel")}</InfoTip>
              </>
            )}
            {isNew(group, now) && (
              <span
                className={cn(CHIP, "border-accent-foreground/40 bg-accent text-accent-foreground")}
              >
                {t("chip.new")}
              </span>
            )}
            <StatusBadge status={group.status} className='h-6 text-[13px]' />
            <InfoTip term={t(`status.${group.status}`)}>{t(`tips.status.${group.status}`)}</InfoTip>
          </div>
        </div>
        <Close>
          <X size={20} aria-hidden='true' />
          <span className='sr-only'>{t("detail.close")}</span>
        </Close>
      </div>

      {group.description && <Description>{group.description}</Description>}

      <dl className='grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm'>
        <dt className='flex items-center gap-1.5 text-muted-foreground'>
          <Folder size={14} aria-hidden='true' />
          {t("detail.category")}
        </dt>
        <dd>{group.categories.name}</dd>
        <dt className='flex items-center gap-1.5 text-muted-foreground'>
          <Calendar size={14} aria-hidden='true' />
          {t("detail.updatedOn")}
        </dt>
        <dd>
          <time dateTime={group.updated_at}>{dateFormat.format(new Date(group.updated_at))}</time>
        </dd>
      </dl>

      {group.status === "full" && (
        <p
          role='note'
          className={cn(NOTICE, "border-status-warning/35 bg-status-warning/10 text-foreground")}
        >
          <CircleAlert
            size={16}
            aria-hidden='true'
            className='mt-px shrink-0 text-status-warning'
          />
          {t("detail.fullNotice")}
        </p>
      )}
      {group.status === "link_broken" && (
        <p
          role='note'
          className={cn(NOTICE, "border-status-danger/35 bg-status-danger/10 text-foreground")}
        >
          <Link2Off size={16} aria-hidden='true' className='mt-px shrink-0 text-status-danger' />
          {t("detail.brokenNotice")}
        </p>
      )}

      <div className='flex flex-col gap-2'>
        <div>
          {failure && (
            <div
              role='alert'
              className={cn(
                NOTICE,
                "mb-2 border-status-danger/40 bg-status-danger/10 text-foreground",
              )}
            >
              <TriangleAlert
                size={16}
                aria-hidden='true'
                className='mt-px shrink-0 text-status-danger'
              />
              {t(inviteErrorKey(failure))}
            </div>
          )}
          {state.status === "blocked" ? (
            <Button asChild className={ACTION}>
              <a href={state.url} target='_blank' rel='noopener noreferrer' onClick={reset}>
                <ExternalLink size={16} aria-hidden='true' />
                {t("detail.openInvite")}
              </a>
            </Button>
          ) : (
            <Button
              type='button'
              disabled={!isActive || isLoading || isUnavailable}
              aria-busy={isLoading}
              onClick={join}
              className={ACTION}
            >
              {isLoading && (
                <LoaderCircle
                  size={16}
                  aria-hidden='true'
                  className='animate-spin motion-reduce:animate-none'
                />
              )}
              {canRetry && !isLoading && <RotateCcw size={16} aria-hidden='true' />}
              {primaryLabel}
            </Button>
          )}
        </div>
        {group.status === "full" && (
          <ReportAction
            icon={Plus}
            label={t("detail.reportNotFull")}
            variant='secondary'
            onClick={() => onReport({ reason: "not_full" })}
          />
        )}
        {group.status === "link_broken" && (
          <ReportAction
            icon={Plus}
            label={t("detail.submitNewLink")}
            variant='default'
            onClick={() => onReport({ reason: "broken_link", linkChoice: "have" })}
          />
        )}
        <ReportAction
          icon={Flag}
          label={t("detail.report")}
          variant='outline'
          onClick={() => onReport()}
        />
      </div>

      {isActive && <Turnstile ref={turnstile} />}
    </div>
  );
}
