import { useRef, useState } from "react";
import type { TurnstileHandle } from "@/components/features/Turnstile/Turnstile";

export type FormTurnstileStatus = "idle" | "loading" | "failed";

export function useFormTurnstile() {
  const ref = useRef<TurnstileHandle>(null);
  const [status, setStatus] = useState<FormTurnstileStatus>("idle");

  const acquire = async (): Promise<string | null> => {
    const widget = ref.current;
    if (widget === null) {
      setStatus("failed");
      return null;
    }

    setStatus("loading");
    try {
      const token = await widget.getToken();
      setStatus("idle");
      return token;
    } catch {
      setStatus("failed");
      return null;
    }
  };

  return { ref, status, acquire };
}
