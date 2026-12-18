import { createContext, useContext } from "react";

export const TurnstileSiteKeyContext = createContext<string | null>(null);

export function useTurnstileSiteKey(): string {
  return useContext(TurnstileSiteKeyContext) ?? import.meta.env.VITE_TURNSTILE_SITE_KEY;
}
