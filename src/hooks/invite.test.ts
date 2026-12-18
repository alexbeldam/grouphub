import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useJoinInvite } from "@/hooks/invite";
import type { InviteResult } from "@/services/invite";

const requestInviteMock = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<InviteResult>>());

vi.mock("@/services/invite", () => ({ requestInvite: requestInviteMock }));

interface FakeTab {
  opener: unknown;
  document: { title: string; body: { textContent: string } };
  location: { href: string };
  close: ReturnType<typeof vi.fn>;
}

const INVITE_URL = "https://chat.whatsapp.com/secret-code";

let tab: FakeTab;
let openMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  tab = {
    opener: "window",
    document: { title: "", body: { textContent: "" } },
    location: { href: "" },
    close: vi.fn(),
  };
  openMock = vi.fn(() => tab);
  vi.stubGlobal("open", openMock);
  requestInviteMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderJoin(getToken: () => Promise<string> = () => Promise.resolve("token-1")) {
  return renderHook(() =>
    useJoinInvite({ groupId: "group-1", getToken, loadingMessage: "Abrindo convite" }),
  );
}

describe("useJoinInvite", () => {
  it("opens the blank tab synchronously before any await and cuts the opener", () => {
    const getToken = vi.fn(() => new Promise<string>(() => undefined));
    const { result } = renderJoin(getToken);

    act(() => {
      result.current.join();
      expect(openMock).toHaveBeenCalledWith("", "_blank");
      expect(tab.opener).toBeNull();
    });
  });

  it("shows the loading message in the blank tab before any await", () => {
    const getToken = vi.fn(() => new Promise<string>(() => undefined));
    const { result } = renderJoin(getToken);

    act(() => {
      result.current.join();
      expect(tab.document.title).toBe("Abrindo convite");
      expect(tab.document.body.textContent).toBe("Abrindo convite");
    });
  });

  it("still navigates when the tab document is not writable", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    Object.defineProperty(tab, "document", {
      get() {
        throw new Error("blocked");
      },
    });
    const { result } = renderJoin();

    await act(async () => result.current.join());

    expect(tab.location.href).toBe(INVITE_URL);
  });

  it("navigates the tab only after a successful request", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    const { result } = renderJoin();

    await act(async () => result.current.join());

    expect(requestInviteMock).toHaveBeenCalledWith("group-1", "token-1");
    expect(tab.location.href).toBe(INVITE_URL);
    expect(tab.close).not.toHaveBeenCalled();
    expect(result.current.state).toEqual({ status: "idle" });
  });

  it("is loading while the request is in flight and ignores a second click", async () => {
    let finish: (value: InviteResult) => void = () => undefined;
    requestInviteMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { result } = renderJoin();

    act(() => result.current.join());
    await vi.waitFor(() => expect(requestInviteMock).toHaveBeenCalled());
    expect(result.current.state).toEqual({ status: "loading" });

    act(() => result.current.join());
    expect(openMock).toHaveBeenCalledTimes(1);

    await act(async () => finish({ ok: true, url: INVITE_URL }));
    expect(result.current.state).toEqual({ status: "idle" });
  });

  it.each([
    "TURNSTILE_FAILED",
    "RATE_LIMITED",
    "GROUP_NOT_AVAILABLE",
    "NETWORK",
    "UNKNOWN",
  ] as const)("closes the tab and reports %s without navigating", async (reason) => {
    requestInviteMock.mockResolvedValue({ ok: false, reason });
    const { result } = renderJoin();

    await act(async () => result.current.join());

    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(tab.location.href).toBe("");
    expect(result.current.state).toEqual({ status: "error", reason });
  });

  it("reports a turnstile failure and skips the request when no token is issued", async () => {
    const { result } = renderJoin(() => Promise.reject(new Error("turnstile error")));

    await act(async () => result.current.join());

    expect(requestInviteMock).not.toHaveBeenCalled();
    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(result.current.state).toEqual({ status: "error", reason: "TURNSTILE_FAILED" });
  });

  it("reports the generic failure when the browser blocks the new tab", async () => {
    openMock.mockReturnValue(null);
    const { result } = renderJoin();

    await act(async () => result.current.join());

    expect(requestInviteMock).not.toHaveBeenCalled();
    expect(result.current.state).toEqual({ status: "error", reason: "UNKNOWN" });
  });

  it("retries with a fresh tab and clears the error on success", async () => {
    requestInviteMock.mockResolvedValueOnce({ ok: false, reason: "NETWORK" });
    const { result } = renderJoin();
    await act(async () => result.current.join());
    expect(result.current.state).toEqual({ status: "error", reason: "NETWORK" });

    requestInviteMock.mockResolvedValueOnce({ ok: true, url: INVITE_URL });
    await act(async () => result.current.join());

    expect(openMock).toHaveBeenCalledTimes(2);
    expect(tab.location.href).toBe(INVITE_URL);
    expect(result.current.state).toEqual({ status: "idle" });
  });

  it("keeps the previous failure while a retry is in flight", async () => {
    requestInviteMock.mockResolvedValueOnce({ ok: false, reason: "RATE_LIMITED" });
    const { result } = renderJoin();
    await act(async () => result.current.join());

    let finish: (value: InviteResult) => void = () => undefined;
    requestInviteMock.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    act(() => result.current.join());
    await vi.waitFor(() => expect(requestInviteMock).toHaveBeenCalledTimes(2));

    expect(result.current.state).toEqual({ status: "loading", previous: "RATE_LIMITED" });

    await act(async () => finish({ ok: false, reason: "NETWORK" }));

    expect(result.current.state).toEqual({ status: "error", reason: "NETWORK" });
  });

  it("starts a first attempt with no previous failure", async () => {
    requestInviteMock.mockReturnValue(new Promise(() => undefined));
    const { result } = renderJoin();

    act(() => result.current.join());
    await vi.waitFor(() => expect(requestInviteMock).toHaveBeenCalled());

    expect(result.current.state).toStrictEqual({ status: "loading" });
  });
});
