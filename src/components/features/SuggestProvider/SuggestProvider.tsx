import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  SuggestContext,
  type SuggestDrafts,
  type SuggestState,
  type SuggestStep,
} from "@/hooks/suggest";

interface SuggestProviderProps {
  children: ReactNode;
}

export function SuggestProvider({ children }: SuggestProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<SuggestStep>("choose");
  const drafts = useRef<Partial<SuggestDrafts>>({});

  const value = useMemo<SuggestState>(() => {
    const clearDrafts = () => {
      drafts.current = {};
    };

    return {
      isOpen,
      step,
      openSuggest: () => {
        clearDrafts();
        setStep("choose");
        setIsOpen(true);
      },
      closeSuggest: () => {
        clearDrafts();
        setIsOpen(false);
      },
      goToStep: setStep,
      getDraft: (form) => drafts.current[form] ?? null,
      saveDraft: (form, values) => {
        drafts.current = { ...drafts.current, [form]: values };
      },
      clearDrafts,
    };
  }, [isOpen, step]);

  return <SuggestContext.Provider value={value}>{children}</SuggestContext.Provider>;
}
