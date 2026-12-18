import { useRef, useState } from "react";
import { useFormTurnstile } from "@/hooks/turnstile";
import type { SubmitFailureCode, SubmitResult } from "@/services/edgeFunction";

export function useSubmitForm() {
  const turnstile = useFormTurnstile();
  const [pending, setPending] = useState(false);
  const [errorCode, setErrorCode] = useState<SubmitFailureCode | null>(null);
  const inFlight = useRef(false);

  const submit = async (send: (token: string) => Promise<SubmitResult>): Promise<boolean> => {
    if (inFlight.current) {
      return false;
    }
    inFlight.current = true;
    setPending(true);
    setErrorCode(null);

    try {
      const token = await turnstile.acquire();
      if (token === null) {
        setErrorCode("TURNSTILE_FAILED");
        return false;
      }
      const result = await send(token);
      if (!result.ok) {
        setErrorCode(result.code);
        return false;
      }
      return true;
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  return {
    turnstileRef: turnstile.ref,
    pending,
    errorCode,
    submit,
    clearError: () => setErrorCode(null),
  };
}
