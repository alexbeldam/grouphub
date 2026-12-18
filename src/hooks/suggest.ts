import { createContext, useContext } from "react";
import type { AdminFormValues, IdeaFormValues } from "@/utils/suggestionSchemas";

export const SUGGEST_STEPS = ["choose", "admin", "member", "idea", "thanks"] as const;

export type SuggestStep = (typeof SUGGEST_STEPS)[number];

export interface SuggestDrafts {
  admin: AdminFormValues;
  idea: IdeaFormValues;
}

export interface SuggestState {
  isOpen: boolean;
  step: SuggestStep;
  openSuggest: () => void;
  closeSuggest: () => void;
  goToStep: (step: SuggestStep) => void;
  getDraft: <K extends keyof SuggestDrafts>(form: K) => SuggestDrafts[K] | null;
  saveDraft: <K extends keyof SuggestDrafts>(form: K, values: SuggestDrafts[K]) => void;
  clearDrafts: () => void;
}

export const SuggestContext = createContext<SuggestState | null>(null);

export function useSuggest(): SuggestState {
  const state = useContext(SuggestContext);
  if (!state) {
    throw new Error("useSuggest must be used inside SuggestProvider");
  }
  return state;
}
