import { useState } from "react";

export interface AccordionState {
  openIds: string[];
  setOpenIds: (ids: string[]) => void;
  allOpen: boolean;
  toggleAll: () => void;
}

export interface AccordionSync {
  key: string;
  open: boolean;
}

export function useAccordionState(visibleIds: string[], sync?: AccordionSync): AccordionState {
  const [requestedIds, setOpenIds] = useState<string[]>([]);
  const [syncedKey, setSyncedKey] = useState(sync?.key);

  if (sync && sync.key !== syncedKey) {
    setSyncedKey(sync.key);
    setOpenIds(sync.open ? visibleIds : []);
  }

  const openIds = requestedIds.filter((id) => visibleIds.includes(id));
  const allOpen = visibleIds.length > 0 && openIds.length === visibleIds.length;

  const toggleAll = () => setOpenIds(allOpen ? [] : visibleIds);

  return { openIds, setOpenIds, allOpen, toggleAll };
}
