import { useCallback, useEffect, useState } from "react";
import {
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  subscribeToAdminSession,
  type AdminSession,
} from "@/services/adminAuth";

export type AdminSessionState =
  | { status: "restoring" }
  | { status: "signedOut"; expired: boolean }
  | { status: "signedIn"; session: AdminSession };

export interface AdminSessionResult {
  state: AdminSessionState;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  expire: () => void;
}

function stateFor(session: AdminSession | null): AdminSessionState {
  if (!session) {
    return { status: "signedOut", expired: false };
  }

  return { status: "signedIn", session };
}

export function useAdminSession(): AdminSessionResult {
  const [state, setState] = useState<AdminSessionState>({ status: "restoring" });

  useEffect(() => {
    let isActive = true;

    getAdminSession()
      .then(stateFor, () => stateFor(null))
      .then((restored) => {
        if (isActive) {
          setState((current) => (current.status === "restoring" ? restored : current));
        }
      });

    const stopListening = subscribeToAdminSession((session) => {
      setState((current) => {
        if (session) {
          return { status: "signedIn", session };
        }

        return current.status === "signedIn" ? { status: "signedOut", expired: true } : current;
      });
    });

    return () => {
      isActive = false;
      stopListening();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInAdmin(email, password);
    setState(stateFor(await getAdminSession()));
  }, []);

  const endSession = useCallback((expired: boolean) => {
    setState({ status: "signedOut", expired });
    signOutAdmin().catch(() => undefined);
  }, []);

  const signOut = useCallback(() => endSession(false), [endSession]);
  const expire = useCallback(() => endSession(true), [endSession]);

  return { state, signIn, signOut, expire };
}
