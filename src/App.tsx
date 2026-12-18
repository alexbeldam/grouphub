import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { ReportDialog, ReportProvider, SuggestDialog, SuggestProvider } from "@/components";
import { Toaster } from "@/components/ui/sonner";
import { useReport } from "@/hooks/report";
import { useSuggest } from "@/hooks/suggest";
import { AdminPlaceholder, DirectoryHost } from "@/pages";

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
  return (
    <SuggestProvider>
      <ReportProvider>
        <CloseModalsOnNavigate />
        <Routes>
          <Route path='/' element={<DirectoryHost />} />
          <Route path='/admin' element={<AdminPlaceholder />} />
        </Routes>
        <SuggestDialog />
        <ReportDialog />
        <Toaster />
      </ReportProvider>
    </SuggestProvider>
  );
}
