import { createContext, useContext } from "react";
import type { Group } from "@/types/domain";
import type { LinkChoice } from "@/utils/reportSchemas";
import type { ReportReason } from "../../supabase/functions/_shared/domain.ts";

export const REPORT_STEPS = ["pick", "form", "thanks"] as const;

export type ReportStep = (typeof REPORT_STEPS)[number];

export interface ReportPreset {
  reason: ReportReason;
  linkChoice?: LinkChoice;
}

export interface ReportState {
  isOpen: boolean;
  step: ReportStep;
  group: Group | null;
  preset: ReportPreset | null;
  canGoBack: boolean;
  openReport: (group: Group, preset?: ReportPreset) => void;
  openReportPicker: () => void;
  chooseGroup: (group: Group) => void;
  backToPicker: () => void;
  finishReport: () => void;
  closeReport: () => void;
}

export const ReportContext = createContext<ReportState | null>(null);

export function useReport(): ReportState {
  const state = useContext(ReportContext);
  if (!state) {
    throw new Error("useReport must be used inside ReportProvider");
  }
  return state;
}
