import type { Session } from "@supabase/supabase-js";
import { getAdminClient } from "@/services/adminSupabase";

export interface AdminSession {
  email: string;
}

export class AdminSignInError extends Error {
  constructor() {
    super("ADMIN_SIGN_IN_FAILED");
  }
}

function toAdminSession(session: Session | null): AdminSession | null {
  if (!session) {
    return null;
  }

  return { email: session.user.email ?? "" };
}

export async function signInAdmin(email: string, password: string): Promise<void> {
  const failure = await getAdminClient()
    .auth.signInWithPassword({ email, password })
    .then(({ error }) => error)
    .catch((error: unknown) => error);

  if (failure) {
    throw new AdminSignInError();
  }
}

export async function signOutAdmin(): Promise<void> {
  await getAdminClient().auth.signOut();
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const { data } = await getAdminClient().auth.getSession();

  return toAdminSession(data.session);
}

export function subscribeToAdminSession(
  listener: (session: AdminSession | null) => void,
): () => void {
  const { data } = getAdminClient().auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
      listener(toAdminSession(session));
      return;
    }

    if (event === "SIGNED_OUT") {
      listener(null);
    }
  });

  return () => data.subscription.unsubscribe();
}
