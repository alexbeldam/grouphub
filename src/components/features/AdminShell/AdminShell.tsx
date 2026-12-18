import { ExternalLink, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router-dom";
import { ADMIN_TABS, type AdminTabKey } from "@/components/features/AdminShell/adminTabs";
import { ThemeToggle } from "@/components/features/ThemeToggle/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useAdminCounts } from "@/hooks/adminCounts";
import { usePendingCount } from "@/hooks/deferredActions";
import type { PendingCounts } from "@/services/adminCounts";
import { cn } from "@/utils/cn";

const BADGE_CAP = 99;

interface AdminShellProps {
  children: ReactNode;
  onSignOut: () => void;
  onSessionExpired: () => void;
}

interface DeferredCounts {
  submissions: number;
  reports: number;
}

function pendingFor(
  tab: AdminTabKey,
  counts: PendingCounts | undefined,
  deferred: DeferredCounts,
): number {
  if (!counts) {
    return 0;
  }

  if (tab === "submissions") {
    return Math.max(0, counts.submissions - deferred.submissions);
  }

  if (tab === "reports") {
    return Math.max(0, counts.reports - deferred.reports);
  }

  return 0;
}

function badgeText(count: number): string {
  return count > BADGE_CAP ? `${BADGE_CAP}+` : String(count);
}

export function AdminShell({ children, onSignOut, onSessionExpired }: AdminShellProps) {
  const { t } = useTranslation();
  const { counts, isRefreshing } = useAdminCounts(onSessionExpired);
  const deferred: DeferredCounts = {
    submissions: usePendingCount("submissions"),
    reports: usePendingCount("reports"),
  };

  return (
    <div className='flex h-dvh w-full flex-col bg-background'>
      <header className='sticky top-0 z-10 flex min-h-14 items-center border-b border-border bg-background pr-1 pl-4 md:pr-3 md:pl-6'>
        <p className='min-w-0 flex-1 truncate text-lg font-semibold'>
          {t("app.nameStart")}
          <span className='text-primary'>{t("app.nameAccent")}</span>
          {t("app.nameEnd")}{" "}
          <span className='text-sm font-medium text-muted-foreground'>{t("admin.suffix")}</span>
        </p>
        <Button asChild variant='ghost' className='size-11'>
          <Link to='/' aria-label={t("admin.shell.openDirectory")}>
            <ExternalLink size={20} aria-hidden='true' />
          </Link>
        </Button>
        <ThemeToggle />
        <Button
          type='button'
          variant='ghost'
          className='size-11'
          aria-label={t("admin.shell.signOut")}
          onClick={onSignOut}
        >
          <LogOut size={20} aria-hidden='true' />
        </Button>
      </header>
      <div className='h-0.5 overflow-hidden'>
        {isRefreshing ? (
          <div role='status' aria-label={t("admin.shell.refreshing")} className='h-full w-full'>
            <div className='h-full w-[35%] animate-admin-refresh bg-ring' />
          </div>
        ) : null}
      </div>
      <nav
        aria-label={t("admin.shell.navigation")}
        className='order-last flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:order-0 md:border-t-0 md:border-b md:px-3 md:pb-0'
      >
        {ADMIN_TABS.map(({ key, path, icon: Icon }) => {
          const label = t(`admin.tabs.${key}`);
          const pending = pendingFor(key, counts, deferred);

          return (
            <NavLink
              key={key}
              to={`/admin/${path}`}
              aria-label={
                pending > 0 ? t("admin.shell.tabWithCount", { label, count: pending }) : label
              }
              className={({ isActive }) =>
                cn(
                  "relative flex min-h-14 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground outline-none hover:bg-muted active:bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring md:min-h-12 md:flex-none md:flex-row md:gap-2 md:px-3.5 md:text-sm",
                  isActive &&
                    "font-semibold text-foreground before:absolute before:inset-x-[18%] before:top-0 before:h-0.75 before:bg-primary md:before:inset-x-0 md:before:top-auto md:before:bottom-0",
                )
              }
            >
              <span className='relative'>
                <Icon size={20} aria-hidden='true' />
                {pending > 0 ? (
                  <span
                    aria-hidden='true'
                    className='absolute -top-2 left-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums ring-2 ring-card md:static md:ml-2 md:inline-flex md:ring-0'
                  >
                    {badgeText(pending)}
                  </span>
                ) : null}
              </span>
              <span aria-hidden='true'>{label}</span>
            </NavLink>
          );
        })}
      </nav>
      <main className='flex-1 overflow-y-auto p-4 md:p-6'>{children}</main>
    </div>
  );
}
