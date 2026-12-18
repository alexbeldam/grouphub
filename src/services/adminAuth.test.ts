import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AdminSignInError,
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  subscribeToAdminSession,
} from "@/services/adminAuth";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock("@/services/adminSupabase", () => ({ getAdminClient: () => ({ auth }) }));

const sessionFor = (email: string) => ({ user: { email } }) as Session;

describe("adminAuth", () => {
  beforeEach(() => {
    Object.values(auth).forEach((mock) => mock.mockReset());
  });

  it("signs in with the typed credentials", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });

    await signInAdmin("a@b.co", "secret");

    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.co", password: "secret" });
  });

  it("rejects every failure with the same error whatever the cause", async () => {
    auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: { message: "Invalid login credentials", status: 400 },
    });
    auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: { message: "User not found", status: 422 },
    });
    auth.signInWithPassword.mockRejectedValueOnce(new Error("network down"));

    const failures = await Promise.all(
      ["a", "b", "c"].map((email) => signInAdmin(email, "x").catch((error: unknown) => error)),
    );

    failures.forEach((failure) => expect(failure).toBeInstanceOf(AdminSignInError));
    expect(new Set(failures.map((failure) => String(failure))).size).toBe(1);
  });

  it("maps the stored session to the admin email, or null", async () => {
    auth.getSession.mockResolvedValueOnce({ data: { session: sessionFor("a@b.co") } });
    auth.getSession.mockResolvedValueOnce({ data: { session: null } });

    await expect(getAdminSession()).resolves.toEqual({ email: "a@b.co" });
    await expect(getAdminSession()).resolves.toBeNull();
  });

  it("signs out through the client", async () => {
    auth.signOut.mockResolvedValue({ error: null });

    await signOutAdmin();

    expect(auth.signOut).toHaveBeenCalledOnce();
  });

  it("reports sign-in and sign-out events, ignores the rest, and unsubscribes", () => {
    const unsubscribe = vi.fn();
    let emit: (event: AuthChangeEvent, session: Session | null) => void = () => {};
    auth.onAuthStateChange.mockImplementation((callback: typeof emit) => {
      emit = callback;
      return { data: { subscription: { unsubscribe } } };
    });
    const listener = vi.fn();

    const stop = subscribeToAdminSession(listener);
    emit("INITIAL_SESSION", null);
    emit("SIGNED_IN", sessionFor("a@b.co"));
    emit("TOKEN_REFRESHED", sessionFor("a@b.co"));
    emit("SIGNED_OUT", null);
    stop();

    expect(listener.mock.calls).toEqual([[{ email: "a@b.co" }], [{ email: "a@b.co" }], [null]]);
    expect(unsubscribe).toHaveBeenCalledOnce();
  });
});
