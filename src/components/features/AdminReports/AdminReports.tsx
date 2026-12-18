import { Flag, Info, RotateCcw, WifiOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { ReportCard, type ConfirmedActionId } from "@/components/features/AdminReports/ReportCard";
import { ReportGroupSection } from "@/components/features/AdminReports/ReportGroupSection";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { codeOf } from "@/hooks/adminGroups";
import { useAdminReports, useReportCache, type GroupChange } from "@/hooks/adminReports";
import { useDeferredActions } from "@/hooks/deferredActions";
import { resolveReport, type ResolveReportRequest } from "@/services/adminReports";
import type { AdminGroupStatus, AdminReport } from "@/types/domain";
import { groupReports, type ReportActionId } from "@/utils/adminReportGroups";

export const REPORTS_SCOPE = "reports";

interface AdminReportsProps {
  onSessionExpired: () => void;
}

interface ResolvedAction {
  request: ResolveReportRequest;
  change: GroupChange | undefined;
  toastKey: string;
}

function statusAction(newStatus: AdminGroupStatus, toastKey: string): ResolvedAction {
  return {
    request: { action: "update_status", newStatus },
    change: { status: newStatus },
    toastKey,
  };
}

function resolveAction(report: AdminReport, action: ReportActionId): ResolvedAction {
  switch (action) {
    case "apply_new_link":
      return {
        request: { action: "apply_new_link" },
        change: { status: "active", inviteCode: report.newInviteCode ?? report.group.inviteCode },
        toastKey: "apply_new_link",
      };
    case "mark_active":
      return statusAction("active", "mark_active");
    case "mark_full":
      return statusAction("full", "mark_full");
    case "mark_broken":
      return statusAction("link_broken", "mark_broken");
    case "remove":
      return statusAction("soft_deleted", "removed");
    case "dismiss":
      return { request: { action: "dismiss" }, change: undefined, toastKey: "dismissed" };
  }
}

function ReportsSkeleton() {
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

function addTo<T>(current: ReadonlySet<T>, value: T): ReadonlySet<T> {
  return new Set(current).add(value);
}

function without<T>(current: ReadonlySet<T>, value: T): ReadonlySet<T> {
  const next = new Set(current);
  next.delete(value);
  return next;
}

export function AdminReports({ onSessionExpired }: AdminReportsProps) {
  const { t } = useTranslation();
  const query = useAdminReports(onSessionExpired);
  const { removeReport, changeGroup } = useReportCache();
  const { schedule, pendingIds } = useDeferredActions();
  const [failures, setFailures] = useState<ReadonlyMap<string, string>>(new Map());
  const [goneIds, setGoneIds] = useState<ReadonlySet<string>>(new Set());
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [resolvedGroupIds, setResolvedGroupIds] = useState<ReadonlySet<string>>(new Set());

  const clearFailure = (id: string) => {
    setFailures((current) => {
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  };

  const fail = (report: AdminReport, error: unknown) => {
    const code = codeOf(error);
    if (code === "NOT_FOUND") {
      setGoneIds((current) => addTo(current, report.id));
      return;
    }
    if (code === "GROUP_NOT_AVAILABLE") {
      changeGroup(report.group.id, { status: "soft_deleted" });
    }
    setFailures((current) => new Map(current).set(report.id, code));
  };

  const acknowledgeGone = (id: string) => {
    setGoneIds((current) => without(current, id));
    removeReport(id);
  };

  const settle = async (report: AdminReport, resolved: ResolvedAction) => {
    await resolveReport(report.id, resolved.request);
    removeReport(report.id, resolved.change);
    setResolvedGroupIds((current) => addTo(current, report.group.id));
  };

  const defer = (report: AdminReport, action: ReportActionId) => {
    const resolved = resolveAction(report, action);
    clearFailure(report.id);
    schedule({
      id: report.id,
      scope: REPORTS_SCOPE,
      message: t(`admin.reports.toast.${resolved.toastKey}`),
      run: () => settle(report, resolved),
      onFailure: (error) => fail(report, error),
    });
  };

  const confirmed = async (report: AdminReport, action: ConfirmedActionId) => {
    const resolved = resolveAction(report, action);
    clearFailure(report.id);
    setBusyIds((current) => addTo(current, report.id));
    try {
      await settle(report, resolved);
      toast.success(t(`admin.reports.toast.${resolved.toastKey}`));
    } catch (error) {
      fail(report, error);
    } finally {
      setBusyIds((current) => without(current, report.id));
    }
  };

  const list = query.data;
  const shown = (list ?? []).filter(({ id }) => !pendingIds.has(id));
  const waiting = shown.filter(({ id }) => !goneIds.has(id)).length;
  const groups = groupReports(shown);
  const pendingGroupIds = new Set(
    (list ?? []).filter(({ id }) => pendingIds.has(id)).map(({ group }) => group.id),
  );
  const isHandled = (groupId: string) =>
    pendingGroupIds.has(groupId) || resolvedGroupIds.has(groupId);

  return (
    <section className='flex w-full flex-col gap-3'>
      {list === undefined ? null : (
        <p aria-live='polite' className='text-[13px] text-muted-foreground'>
          {t("admin.reports.count", {
            reports: t("admin.reports.reportsCount", { count: waiting }),
            groups: t("admin.reports.groupsCount", { count: groups.length }),
          })}
        </p>
      )}
      {query.isError && list !== undefined ? (
        <FormNotice variant='neutral'>{t("admin.reports.stale")}</FormNotice>
      ) : null}
      {query.isPending ? <ReportsSkeleton /> : null}
      {query.isError && list === undefined ? (
        <div
          role='alert'
          className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'
        >
          <WifiOff size={28} aria-hidden='true' className='text-muted-foreground' />
          <p className='text-lg font-semibold'>{t("admin.reports.loadError.title")}</p>
          <p className='max-w-prose text-sm text-muted-foreground'>
            {t("admin.reports.loadError.body")}
          </p>
          <Button type='button' className='min-h-11' onClick={() => void query.refetch()}>
            <RotateCcw size={18} aria-hidden='true' />
            {t("admin.reports.loadError.retry")}
          </Button>
        </div>
      ) : null}
      {list !== undefined && shown.length === 0 ? (
        <div className='flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong p-8 text-center'>
          <Flag size={28} aria-hidden='true' className='text-muted-foreground' />
          <p className='text-lg font-semibold'>{t("admin.reports.empty.title")}</p>
          <p className='max-w-prose text-sm text-muted-foreground'>
            {t("admin.reports.empty.body")}
          </p>
        </div>
      ) : null}
      {groups.length > 0 ? (
        <div className='columns-1 gap-4 md:columns-2 xl:columns-3'>
          {groups.map((entry) => (
            <ReportGroupSection key={entry.group.id} entry={entry}>
              {entry.reports.map((report) =>
                goneIds.has(report.id) ? (
                  <li
                    key={report.id}
                    role='status'
                    className='flex items-start gap-2 rounded-lg border border-border bg-muted p-3 text-[13px]'
                  >
                    <Info
                      size={16}
                      aria-hidden='true'
                      className='mt-0.5 shrink-0 text-muted-foreground'
                    />
                    <p className='flex-1'>{t("admin.reports.gone")}</p>
                    <Button
                      type='button'
                      variant='ghost'
                      className='h-11'
                      onClick={() => acknowledgeGone(report.id)}
                    >
                      {t("admin.reports.goneOk")}
                    </Button>
                  </li>
                ) : (
                  <ReportCard
                    key={report.id}
                    report={report}
                    failureCode={failures.get(report.id) ?? null}
                    isBusy={busyIds.has(report.id)}
                    showSiblingHint={isHandled(report.group.id)}
                    onDeferred={(action) => defer(report, action)}
                    onConfirmed={(action) => void confirmed(report, action)}
                  />
                ),
              )}
            </ReportGroupSection>
          ))}
        </div>
      ) : null}
    </section>
  );
}
