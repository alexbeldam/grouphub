import { Turnstile as TurnstileWidget, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useTurnstileSiteKey } from "@/hooks/turnstileSiteKey";
import { useImperativeHandle, useRef, type Ref } from "react";

export interface TurnstileHandle {
  getToken: () => Promise<string>;
}

interface PendingToken {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}

type WidgetPhase = "solving" | "failed";

interface TurnstileProps {
  ref: Ref<TurnstileHandle>;
}

export function Turnstile({ ref }: TurnstileProps) {
  const siteKey = useTurnstileSiteKey();
  const widgetRef = useRef<TurnstileInstance>(null);
  const readyToken = useRef<string | null>(null);
  const phase = useRef<WidgetPhase>("solving");
  const pending = useRef<PendingToken[]>([]);

  const restart = () => {
    phase.current = "solving";
    widgetRef.current?.reset();
  };

  const settleWaiters = (outcome: (request: PendingToken) => void) => {
    const waiters = pending.current;
    pending.current = [];
    waiters.forEach(outcome);
  };

  const handleSolved = (token: string) => {
    const [first, ...rest] = pending.current;
    if (!first) {
      readyToken.current = token;
      return;
    }
    pending.current = rest;
    first.resolve(token);
    restart();
  };

  useImperativeHandle(ref, () => ({
    getToken: () => {
      const token = readyToken.current;
      if (token !== null) {
        readyToken.current = null;
        restart();
        return Promise.resolve(token);
      }

      return new Promise<string>((resolve, reject) => {
        pending.current.push({ resolve, reject });
        if (phase.current === "failed") {
          restart();
        }
      });
    },
  }));

  return (
    <TurnstileWidget
      ref={widgetRef}
      siteKey={siteKey}
      options={{ appearance: "interaction-only", responseField: false }}
      onSuccess={handleSolved}
      onExpire={() => {
        readyToken.current = null;
      }}
      onError={() => {
        phase.current = "failed";
        readyToken.current = null;
        settleWaiters((request) => request.reject(new Error("turnstile error")));
      }}
    />
  );
}
