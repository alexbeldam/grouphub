import {
  CircleAlert,
  CircleCheck,
  Flag,
  Info,
  Link as LinkIcon,
  Link2Off,
  ShieldCheck,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ContactBlock } from "@/components/commons/ContactBlock/ContactBlock";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { InviteLink } from "@/components/commons/InviteLink/InviteLink";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { AdminReport } from "@/types/domain";
import { actionsFor, type ReportActionId } from "@/utils/adminReportGroups";
import type { ReportReason } from "../../../../supabase/functions/_shared/domain.ts";

const dateFormat = new Intl.DateTimeFormat("pt-BR");

const REASON_ICONS: Record<ReportReason, LucideIcon> = {
  broken_link: Link2Off,
  full: CircleAlert,
  not_full: CircleCheck,
  abusive: Flag,
  admin_takedown: Trash2,
};

const ACTION_ICONS: Record<ReportActionId, LucideIcon> = {
  apply_new_link: LinkIcon,
  mark_active: CircleCheck,
  mark_full: CircleAlert,
  mark_broken: Link2Off,
  remove: Trash2,
  dismiss: X,
};

const chipClass =
  "inline-flex h-5.5 shrink-0 items-center gap-1 rounded-full border border-border-strong px-2 text-xs font-medium text-foreground";

export type ConfirmedActionId = Extract<ReportActionId, "remove" | "dismiss">;

interface ReportCardProps {
  report: AdminReport;
  failureCode: string | null;
  isBusy: boolean;
  showSiblingHint: boolean;
  onDeferred: (action: ReportActionId) => void;
  onConfirmed: (action: ConfirmedActionId) => void;
}

function failureKey(code: string | null): string | null {
  if (code === null) {
    return null;
  }

  return code === "GROUP_NOT_AVAILABLE"
    ? "admin.reports.failure.GROUP_NOT_AVAILABLE"
    : "admin.reports.failure.generic";
}

function isConfirmed(action: ReportActionId): action is ConfirmedActionId {
  return action === "remove" || action === "dismiss";
}

export function ReportCard({
  report,
  failureCode,
  isBusy,
  showSiblingHint,
  onDeferred,
  onConfirmed,
}: ReportCardProps) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState<ConfirmedActionId | null>(null);
  const actions = actionsFor(report);
  const failureMessageKey = failureKey(failureCode);
  const ReasonIcon = REASON_ICONS[report.reason];
  const isAbuse = report.reason === "abusive";
  const dismissKey = isAbuse ? "dismiss_abuse" : "dismiss_report";
  const removeKey = report.group.kind === "channel" ? "remove_channel" : "remove_group";
  const confirmKey = confirming === "remove" ? "remove" : dismissKey;

  const labelOf = (action: ReportActionId): string => {
    if (action === "remove") {
      return t(`admin.reports.actions.${removeKey}`);
    }
    if (action === "dismiss") {
      return t(`admin.reports.actions.${dismissKey}`);
    }
    return t(`admin.reports.actions.${action}`);
  };

  const press = (action: ReportActionId) => {
    if (isConfirmed(action)) {
      setConfirming(action);
      return;
    }
    onDeferred(action);
  };

  const renderButton = (action: ReportActionId, variant: "default" | "outline" | "danger") => {
    const Icon = ACTION_ICONS[action];
    return (
      <Button
        key={action}
        type='button'
        variant={variant}
        className='min-h-11 w-full'
        disabled={isBusy}
        onClick={() => press(action)}
      >
        <Icon size={18} aria-hidden='true' />
        {labelOf(action)}
      </Button>
    );
  };

  return (
    <li className='flex flex-col gap-3 rounded-lg border border-border bg-card p-3'>
      {failureMessageKey ? <FormNotice variant='danger'>{t(failureMessageKey)}</FormNotice> : null}
      <div className='flex flex-wrap items-center gap-1.5'>
        <span className={chipClass}>
          <ReasonIcon size={12} aria-hidden='true' />
          {t(`admin.reports.reason.${report.reason}`)}
        </span>
        {report.isGroupAdmin ? (
          <span className={chipClass}>
            <ShieldCheck size={12} aria-hidden='true' />
            {t("admin.reports.claim.admin")}
          </span>
        ) : null}
      </div>
      {showSiblingHint ? (
        <FormNotice variant='neutral'>{t("admin.reports.siblingHint")}</FormNotice>
      ) : null}
      <div className='flex flex-col'>
        {report.newInviteCode ? (
          <>
            <p className='text-xs font-medium text-muted-foreground'>
              {t("admin.reports.newInvite")}
            </p>
            <InviteLink kind={report.group.kind} code={report.newInviteCode} />
          </>
        ) : null}
        <p className='text-xs font-medium text-muted-foreground'>
          {t("admin.reports.currentInvite")}
        </p>
        <InviteLink kind={report.group.kind} code={report.group.inviteCode} />
      </div>
      {report.details ? (
        <p className='text-[13px] leading-4.5 wrap-break-word'>{report.details}</p>
      ) : null}
      {report.contactWhatsapp ? (
        <ContactBlock
          label={t("admin.reports.contact")}
          phone={report.contactWhatsapp}
          isConsented={report.isContactConsented}
        />
      ) : null}
      <p className='text-xs text-muted-foreground'>
        {t("admin.reports.sentAt", { date: dateFormat.format(new Date(report.createdAt)) })}
      </p>
      <div className='flex flex-col gap-2'>
        {actions.note ? (
          <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>
            <Info size={14} aria-hidden='true' />
            {t(`admin.reports.note.${actions.note}`)}
          </p>
        ) : null}
        {actions.primary ? renderButton(actions.primary, "default") : null}
        {actions.secondary ? renderButton(actions.secondary, "outline") : null}
        <div className='mt-1 flex flex-col gap-2 border-t border-border pt-2'>
          {actions.danger.map((action) => renderButton(action, "danger"))}
        </div>
      </div>
      <AlertDialog
        open={confirming !== null}
        onOpenChange={(open) => (open ? undefined : setConfirming(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t(`admin.reports.confirm.${confirmKey}.title`)}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(`admin.reports.confirm.${confirmKey}.body`)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.reports.confirm.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirming !== null) {
                  onConfirmed(confirming);
                }
              }}
            >
              {t(`admin.reports.confirm.${confirmKey}.confirm`)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
