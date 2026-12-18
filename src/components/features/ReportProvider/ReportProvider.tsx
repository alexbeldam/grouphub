import { useMemo, useState, type ReactNode } from "react";
import {
  ReportContext,
  type ReportPreset,
  type ReportState,
  type ReportStep,
} from "@/hooks/report";
import type { Group } from "@/types/domain";

interface ReportProviderProps {
  children: ReactNode;
}

interface Session {
  isOpen: boolean;
  step: ReportStep;
  group: Group | null;
  preset: ReportPreset | null;
  startedFromPicker: boolean;
}

const CLOSED: Session = {
  isOpen: false,
  step: "pick",
  group: null,
  preset: null,
  startedFromPicker: false,
};

export function ReportProvider({ children }: ReportProviderProps) {
  const [session, setSession] = useState<Session>(CLOSED);

  const value = useMemo<ReportState>(
    () => ({
      isOpen: session.isOpen,
      step: session.step,
      group: session.group,
      preset: session.preset,
      canGoBack: session.step === "form" && session.startedFromPicker,
      openReport: (group, preset) =>
        setSession({
          isOpen: true,
          step: "form",
          group,
          preset: preset ?? null,
          startedFromPicker: false,
        }),
      openReportPicker: () =>
        setSession({ ...CLOSED, isOpen: true, step: "pick", startedFromPicker: true }),
      chooseGroup: (group) =>
        setSession((current) => ({ ...current, step: "form", group, preset: null })),
      backToPicker: () =>
        setSession((current) => ({ ...current, step: "pick", group: null, preset: null })),
      finishReport: () => setSession((current) => ({ ...current, step: "thanks" })),
      closeReport: () => setSession((current) => ({ ...current, isOpen: false })),
    }),
    [session],
  );

  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>;
}
