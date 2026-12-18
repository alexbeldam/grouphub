import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { DeferredActionToast } from "@/components/features/DeferredActionToast/DeferredActionToast";

export const DEFERRED_ACTION_DELAY_MS = 8000;

export interface DeferredAction {
  id: string;
  scope: string;
  message: string;
  run: () => Promise<void>;
  onFailure: (error: unknown) => void;
}

interface DeferredActionsApi {
  schedule: (action: DeferredAction) => void;
  pendingIds: ReadonlySet<string>;
  pendingCountFor: (scope: string) => number;
}

interface Entry {
  action: DeferredAction;
  timeoutId: ReturnType<typeof setTimeout>;
}

const DeferredActionsContext = createContext<DeferredActionsApi | null>(null);

export function usePendingCount(scope: string): number {
  const api = useContext(DeferredActionsContext);
  return api ? api.pendingCountFor(scope) : 0;
}

export function useDeferredActions(): DeferredActionsApi {
  const api = useContext(DeferredActionsContext);
  if (!api) {
    throw new Error("useDeferredActions must be used inside DeferredActionProvider");
  }
  return api;
}

interface DeferredActionProviderProps {
  children: ReactNode;
}

export function DeferredActionProvider({ children }: DeferredActionProviderProps) {
  const entries = useRef(new Map<string, Entry>());
  const isClosing = useRef(false);
  const [pendingIds, setPendingIds] = useState<ReadonlyMap<string, string>>(new Map());
  const { pathname } = useLocation();

  const hide = useCallback((id: string, scope: string) => {
    setPendingIds((current) => new Map(current).set(id, scope));
  }, []);

  const release = useCallback((id: string) => {
    setPendingIds((current) => {
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  }, []);

  const send = useCallback(
    ({ action }: Entry) => {
      entries.current.delete(action.id);
      toast.dismiss(action.id);
      action.run().then(
        () => release(action.id),
        (error: unknown) => {
          release(action.id);
          action.onFailure(error);
        },
      );
    },
    [release],
  );

  const undo = useCallback(
    (id: string) => {
      const entry = entries.current.get(id);
      if (!entry) {
        return;
      }
      clearTimeout(entry.timeoutId);
      entries.current.delete(id);
      toast.dismiss(id);
      release(id);
    },
    [release],
  );

  const schedule = useCallback(
    (action: DeferredAction) => {
      if (entries.current.has(action.id)) {
        return;
      }
      const entry: Entry = {
        action,
        timeoutId: setTimeout(() => send(entry), DEFERRED_ACTION_DELAY_MS),
      };
      entries.current.set(action.id, entry);
      hide(action.id, action.scope);
      toast.custom(
        () => (
          <DeferredActionToast
            message={action.message}
            durationMs={DEFERRED_ACTION_DELAY_MS}
            onUndo={() => undo(action.id)}
          />
        ),
        { id: action.id, duration: Infinity, className: "relative overflow-hidden" },
      );
    },
    [hide, send, undo],
  );

  useEffect(
    () => () => {
      if (isClosing.current) {
        return;
      }
      for (const entry of [...entries.current.values()]) {
        clearTimeout(entry.timeoutId);
        send(entry);
      }
    },
    [pathname, send],
  );

  useEffect(() => {
    const drop = () => {
      isClosing.current = true;
      for (const { timeoutId } of entries.current.values()) {
        clearTimeout(timeoutId);
      }
      entries.current.clear();
      setPendingIds(new Map());
    };
    const resume = () => {
      isClosing.current = false;
    };

    window.addEventListener("pagehide", drop);
    window.addEventListener("pageshow", resume);
    return () => {
      window.removeEventListener("pagehide", drop);
      window.removeEventListener("pageshow", resume);
    };
  }, []);

  const api = useMemo<DeferredActionsApi>(
    () => ({
      schedule,
      pendingIds: new Set(pendingIds.keys()),
      pendingCountFor: (scope) =>
        [...pendingIds.values()].filter((value) => value === scope).length,
    }),
    [schedule, pendingIds],
  );

  return <DeferredActionsContext.Provider value={api}>{children}</DeferredActionsContext.Provider>;
}
