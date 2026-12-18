import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AdminCategories } from "@/components/features/AdminCategories/AdminCategories";
import { AdminGroups } from "@/components/features/AdminGroups/AdminGroups";
import { AdminLogin } from "@/components/features/AdminLogin/AdminLogin";
import { AdminReports } from "@/components/features/AdminReports/AdminReports";
import { AdminSubmissions } from "@/components/features/AdminSubmissions/AdminSubmissions";
import { AdminSessionCheck } from "@/components/features/AdminSessionCheck/AdminSessionCheck";
import { AdminShell } from "@/components/features/AdminShell/AdminShell";
import { ADMIN_TABS } from "@/components/features/AdminShell/adminTabs";
import { DeferredActionProvider } from "@/hooks/deferredActions";
import { useAdminSession } from "@/hooks/auth";
import { useNoIndex } from "@/hooks/noindex";

const DEFAULT_TAB_PATH = `/admin/${ADMIN_TABS[0].path}`;

function createAdminQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });
}

export function Admin() {
  const { state, signIn, signOut, expire } = useAdminSession();
  const [queryClient] = useState(createAdminQueryClient);
  useNoIndex();

  useEffect(() => {
    if (state.status === "signedOut") {
      queryClient.clear();
    }
  }, [state.status, queryClient]);

  if (state.status === "restoring") {
    return <AdminSessionCheck />;
  }

  if (state.status === "signedOut") {
    return <AdminLogin expired={state.expired} onSignIn={signIn} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <DeferredActionProvider>
        <AdminShell onSignOut={signOut} onSessionExpired={expire}>
          <Routes>
            {ADMIN_TABS.map(({ key, path }) => (
              <Route
                key={key}
                path={path}
                element={
                  key === "submissions" ? (
                    <AdminSubmissions onSessionExpired={expire} />
                  ) : key === "reports" ? (
                    <AdminReports onSessionExpired={expire} />
                  ) : key === "groups" ? (
                    <AdminGroups onSessionExpired={expire} />
                  ) : (
                    <AdminCategories onSessionExpired={expire} />
                  )
                }
              />
            ))}
            <Route path='*' element={<Navigate to={DEFAULT_TAB_PATH} replace />} />
          </Routes>
        </AdminShell>
      </DeferredActionProvider>
    </QueryClientProvider>
  );
}
