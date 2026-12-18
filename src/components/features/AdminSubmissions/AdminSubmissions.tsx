import { ArrowDownUp, Inbox, Info, RotateCcw, WifiOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { SubmissionCard } from "@/components/features/AdminSubmissions/SubmissionCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSubmissions, useRemoveSubmission } from "@/hooks/adminSubmissions";
import { useDeferredActions } from "@/hooks/deferredActions";
import { codeOf } from "@/hooks/adminGroups";
import { approveSubmission, dismissSubmission } from "@/services/adminSubmissions";
import type { AdminSubmission } from "@/types/domain";
import { flipOrder, sortSubmissions, type SubmissionOrder } from "@/utils/adminSubmissionOrder";

export const SUBMISSIONS_SCOPE = "submissions";

interface AdminSubmissionsProps {
  onSessionExpired: () => void;
}

function SubmissionsSkeleton() {
  return (
    <ul aria-busy='true' className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
      {[0, 1, 2].map((index) => (
        <li key={index}>
          <Skeleton className='h-64 w-full rounded-lg' />
        </li>
      ))}
    </ul>
  );
}

export function AdminSubmissions({ onSessionExpired }: AdminSubmissionsProps) {
  const { t } = useTranslation();
  const query = useAdminSubmissions(onSessionExpired);
  const removeSubmission = useRemoveSubmission();
  const { schedule, pendingIds } = useDeferredActions();
  const [order, setOrder] = useState<SubmissionOrder>("oldest");
  const [failures, setFailures] = useState<ReadonlyMap<string, string>>(new Map());
  const [goneIds, setGoneIds] = useState<ReadonlySet<string>>(new Set());
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());

  const clearFailure = (id: string) => {
    setFailures((current) => {
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  };

  const fail = (id: string, error: unknown) => {
    const code = codeOf(error);
    if (code === "NOT_FOUND") {
      setGoneIds((current) => new Set(current).add(id));
      return;
    }
    setFailures((current) => new Map(current).set(id, code));
  };

  const acknowledgeGone = (id: string) => {
    setGoneIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    removeSubmission(id);
  };

  const approve = (submission: AdminSubmission, isOfficial: boolean) => {
    clearFailure(submission.id);
    schedule({
      id: submission.id,
      scope: SUBMISSIONS_SCOPE,
      message: t("admin.submissions.approved"),
      run: async () => {
        await approveSubmission(submission.id, isOfficial);
        removeSubmission(submission.id);
      },
      onFailure: (error) => fail(submission.id, error),
    });
  };

  const dismiss = async (submission: AdminSubmission) => {
    clearFailure(submission.id);
    setBusyIds((current) => new Set(current).add(submission.id));
    try {
      await dismissSubmission(submission.id);
      removeSubmission(submission.id);
      const isIdea = submission.suggestionType === "group_idea";
      toast.success(t(isIdea ? "admin.submissions.closed" : "admin.submissions.discarded"));
    } catch (error) {
      fail(submission.id, error);
    } finally {
      setBusyIds((current) => {
        const next = new Set(current);
        next.delete(submission.id);
        return next;
      });
    }
  };

  const list = query.data;
  const sorted = list === undefined ? [] : sortSubmissions(list, order);
  const shown = sorted.filter(({ id }) => !pendingIds.has(id));
  const waiting = shown.filter(({ id }) => !goneIds.has(id)).length;

  return (
    <section className='flex w-full flex-col gap-3'>
      {list === undefined ? null : (
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <p aria-live='polite' className='text-[13px] text-muted-foreground'>
            {t("admin.submissions.count", { count: waiting })}
          </p>
          <Button
            type='button'
            variant='outline'
            className='min-h-11 px-3'
            onClick={() => setOrder(flipOrder(order))}
          >
            <ArrowDownUp size={16} aria-hidden='true' />
            {t(`admin.submissions.sort.${order}`)}
          </Button>
        </div>
      )}
      {query.isError && list !== undefined ? (
        <FormNotice variant='neutral'>{t("admin.submissions.stale")}</FormNotice>
      ) : null}
      {query.isPending ? <SubmissionsSkeleton /> : null}
      {query.isError && list === undefined ? (
        <div
          role='alert'
          className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'
        >
          <WifiOff size={28} aria-hidden='true' className='text-muted-foreground' />
          <p className='text-lg font-semibold'>{t("admin.submissions.loadError.title")}</p>
          <p className='max-w-prose text-sm text-muted-foreground'>
            {t("admin.submissions.loadError.body")}
          </p>
          <Button type='button' className='min-h-11' onClick={() => void query.refetch()}>
            <RotateCcw size={18} aria-hidden='true' />
            {t("admin.submissions.loadError.retry")}
          </Button>
        </div>
      ) : null}
      {list !== undefined && shown.length === 0 ? (
        <div className='flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong p-8 text-center'>
          <Inbox size={28} aria-hidden='true' className='text-muted-foreground' />
          <p className='text-lg font-semibold'>{t("admin.submissions.empty.title")}</p>
          <p className='max-w-prose text-sm text-muted-foreground'>
            {t("admin.submissions.empty.body")}
          </p>
        </div>
      ) : null}
      {shown.length > 0 ? (
        <ul className='columns-1 gap-4 md:columns-2 xl:columns-3'>
          {shown.map((submission) =>
            goneIds.has(submission.id) ? (
              <li
                key={submission.id}
                role='status'
                className='mb-4 flex break-inside-avoid items-start gap-2 rounded-lg border border-border bg-muted p-3 text-[13px]'
              >
                <Info
                  size={16}
                  aria-hidden='true'
                  className='mt-0.5 shrink-0 text-muted-foreground'
                />
                <p className='flex-1'>{t("admin.submissions.gone")}</p>
                <Button
                  type='button'
                  variant='ghost'
                  className='h-11'
                  onClick={() => acknowledgeGone(submission.id)}
                >
                  {t("admin.submissions.goneOk")}
                </Button>
              </li>
            ) : (
              <SubmissionCard
                key={submission.id}
                submission={submission}
                failureCode={failures.get(submission.id) ?? null}
                isBusy={busyIds.has(submission.id)}
                onApprove={(isOfficial) => approve(submission, isOfficial)}
                onDismiss={() => void dismiss(submission)}
              />
            ),
          )}
        </ul>
      ) : null}
    </section>
  );
}
