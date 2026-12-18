import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { ReportDialog, ReportProvider, SuggestDialog, SuggestProvider } from "@/components";
import { Toaster } from "@/components/ui/sonner";
import { useReport } from "@/hooks/report";
import { useSuggest } from "@/hooks/suggest";
import { DirectoryHost } from "@/pages";

const Admin = lazy(async () => {
  const { Admin: Page } = await import("@/pages/Admin/Admin");
  return { default: Page };
});

const ABOVE_ADMIN_TAB_BAR = { bottom: "calc(3.5rem + 0.5rem + env(safe-area-inset-bottom))" };

function CloseModalsOnNavigate() {
  const { pathname } = useLocation();
  const { closeSuggest } = useSuggest();
  const { closeReport } = useReport();

  useEffect(() => {
    closeSuggest();
    closeReport();
  }, [pathname]);

  return null;
}

export function App() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <SuggestProvider>
      <ReportProvider>
        <CloseModalsOnNavigate />
        <Routes>
          <Route path='/' element={<DirectoryHost />} />
          <Route
            path='/admin/*'
            element={
              <Suspense fallback={null}>
                <Admin />
              </Suspense>
            }
          />
        </Routes>
        <SuggestDialog />
        <ReportDialog />
        <Toaster mobileOffset={isAdminRoute ? ABOVE_ADMIN_TAB_BAR : undefined} />
      </ReportProvider>
    </SuggestProvider>
  );
}
