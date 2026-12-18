import {
  Check,
  ChevronDown,
  ExternalLink,
  Folder,
  Info,
  Lightbulb,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ContactBlock } from "@/components/commons/ContactBlock/ContactBlock";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { SwitchRow } from "@/components/commons/SwitchRow/SwitchRow";
import { Megaphone } from "lucide-react";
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
import type { AdminSubmission } from "@/types/domain";
import { cn } from "@/utils/cn";
import { INNER_RING_CONTROL, INNER_RING_TARGET } from "@/utils/focusRing";
import { inviteUrlFor } from "../../../../supabase/functions/_shared/invite-code.ts";

const dateFormat = new Intl.DateTimeFormat("pt-BR");

interface SubmissionCardProps {
  submission: AdminSubmission;
  failureCode: string | null;
  isBusy: boolean;
  onApprove: (isOfficial: boolean) => void;
  onDismiss: () => void;
}

const chipClass =
  "inline-flex h-5.5 shrink-0 items-center gap-1 rounded-full border border-border-strong px-2 text-xs font-medium text-foreground";

function failureKey(code: string | null): string | null {
  if (code === null) {
    return null;
  }

  return code === "INVITE_CODE_IN_USE" || code === "CATEGORY_EXISTS"
    ? `admin.submissions.failure.${code}`
    : "admin.submissions.failure.generic";
}

export function SubmissionCard({
  submission,
  failureCode,
  isBusy,
  onApprove,
  onDismiss,
}: SubmissionCardProps) {
  const { t } = useTranslation();
  const [isOfficial, setIsOfficial] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const isIdea = submission.suggestionType === "group_idea";
  const detailsId = `details-${submission.id}`;
  const failureMessageKey = failureKey(failureCode);
  const confirmKey = isIdea ? "close" : "discard";

  return (
    <li className='mb-4 flex break-inside-avoid flex-col gap-3 rounded-lg border border-border bg-card p-3'>
      {failureMessageKey ? <FormNotice variant='danger'>{t(failureMessageKey)}</FormNotice> : null}
      <div className='flex flex-wrap items-center gap-1.5'>
        <span className={chipClass}>
          {isIdea ? (
            <Lightbulb size={12} aria-hidden='true' />
          ) : (
            <Users size={12} aria-hidden='true' />
          )}
          {t(`admin.submissions.type.${submission.suggestionType}`)}
        </span>
        {submission.kind === "channel" ? (
          <span className={chipClass}>
            <Megaphone size={12} aria-hidden='true' />
            {t("chip.channel")}
          </span>
        ) : null}
      </div>
      <div className='flex flex-col gap-1'>
        <h3 className='text-[15px] leading-5 font-medium wrap-break-word text-pretty'>
          {submission.groupName}
        </h3>
        <p className='flex items-center gap-1.5 text-[13px] text-muted-foreground'>
          <Folder size={14} aria-hidden='true' className='shrink-0' />
          {submission.categoryName ? (
            <span className='truncate'>{submission.categoryName}</span>
          ) : (
            <span className='truncate font-medium text-accent-foreground'>
              {t("admin.submissions.newCategory", { name: submission.suggestedCategoryName })}
            </span>
          )}
        </p>
      </div>
      {submission.contactWhatsapp ? (
        <ContactBlock
          label={t(`admin.submissions.contact.${submission.suggestionType}`)}
          phone={submission.contactWhatsapp}
          isConsented={submission.isContactConsented}
        />
      ) : (
        <p className='flex items-center gap-1.5 text-[13px] text-muted-foreground'>
          <Info size={14} aria-hidden='true' />
          {t("admin.submissions.contact.none")}
        </p>
      )}
      <Button
        type='button'
        variant='ghost'
        className='min-h-11 justify-start px-2'
        aria-expanded={isExpanded}
        aria-controls={detailsId}
        onClick={() => setIsExpanded((current) => !current)}
      >
        <ChevronDown
          size={18}
          aria-hidden='true'
          className={cn(
            "transition-transform motion-reduce:transition-none",
            isExpanded && "rotate-180",
          )}
        />
        {t("admin.submissions.details.show")}
      </Button>
      {isExpanded ? (
        <dl id={detailsId} className='grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]'>
          <dt className='text-muted-foreground'>{t("admin.submissions.details.description")}</dt>
          <dd className='wrap-break-word'>
            {submission.description ?? t("admin.submissions.details.noDescription")}
          </dd>
          {submission.inviteCode ? (
            <>
              <dt className='text-muted-foreground'>{t("admin.submissions.details.invite")}</dt>
              <dd>
                <a
                  href={inviteUrlFor(submission.kind, submission.inviteCode)}
                  target='_blank'
                  rel='noopener noreferrer'
                  aria-label={t("admin.submissions.details.testInvite", {
                    code: submission.inviteCode,
                  })}
                  className={`${INNER_RING_CONTROL} inline-flex min-h-11 items-center gap-2`}
                >
                  <span
                    className={`${INNER_RING_TARGET} rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px] leading-4.5 break-all hover:bg-secondary`}
                  >
                    {submission.inviteCode}
                  </span>
                  <ExternalLink size={14} aria-hidden='true' />
                </a>
              </dd>
            </>
          ) : null}
          <dt className='text-muted-foreground'>{t("admin.submissions.details.sentAt")}</dt>
          <dd>{dateFormat.format(new Date(submission.createdAt))}</dd>
        </dl>
      ) : null}
      <div className='flex flex-col gap-2'>
        {isIdea ? null : (
          <>
            <SwitchRow
              id={`official-${submission.id}`}
              label={t("admin.submissions.official.label")}
              description={t("admin.submissions.official.description")}
              checked={isOfficial}
              onCheckedChange={setIsOfficial}
              disabled={isBusy}
            />
            <Button
              type='button'
              className='min-h-11 w-full'
              disabled={isBusy}
              onClick={() => onApprove(isOfficial)}
            >
              <Check size={18} aria-hidden='true' />
              {t("admin.submissions.actions.approve")}
            </Button>
          </>
        )}
        <div className='mt-1 border-t border-border pt-2'>
          <Button
            type='button'
            variant={isIdea ? "outline" : "danger"}
            className='min-h-11 w-full'
            disabled={isBusy}
            onClick={() => setIsConfirming(true)}
          >
            {isIdea ? (
              <Check size={18} aria-hidden='true' />
            ) : (
              <Trash2 size={18} aria-hidden='true' />
            )}
            {t(isIdea ? "admin.submissions.actions.close" : "admin.submissions.actions.discard")}
          </Button>
        </div>
      </div>
      <AlertDialog open={isConfirming} onOpenChange={setIsConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t(`admin.submissions.confirm.${confirmKey}.title`)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(`admin.submissions.confirm.${confirmKey}.body`)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.submissions.confirm.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={onDismiss}>
              {t(`admin.submissions.confirm.${confirmKey}.confirm`)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
