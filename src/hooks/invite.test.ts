import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useJoinInvite } from "@/hooks/invite";
import type { InviteResult } from "@/services/invite";

const requestInviteMock = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<InviteResult>>());

vi.mock("@/services/invite", () => ({ requestInvite: requestInviteMock }));

interface FakeTab {
  opener: unknown;
}

const INVITE_URL = "https://chat.whatsapp.com/secret-code";

let tab: FakeTab;
let openMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  tab = { opener: "window" };
  openMock = vi.fn(() => tab);
  vi.stubGlobal("open", openMock);
  requestInviteMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderJoin(getToken: () => Promise<string> = () => Promise.resolve("token-1")) {
  return renderHook(() => useJoinInvite({ groupId: "group-1", getToken }));
}

describe("useJoinInvite", () => {
  it("opens no tab while the invite is being requested", async () => {
    requestInviteMock.mockReturnValue(new Promise(() => undefined));
    const { result } = renderJoin();

    act(() => result.current.join());
    await vi.waitFor(() => expect(requestInviteMock).toHaveBeenCalled());

    expect(openMock).not.toHaveBeenCalled();
  });

  it("opens the invite in a new tab with the opener cut once it arrives", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    const { result } = renderJoin();

    await act(async () => result.current.join());

    expect(requestInviteMock).toHaveBeenCalledWith("group-1", "token-1");
    expect(openMock).toHaveBeenCalledTimes(1);
    expect(openMock).toHaveBeenCalledWith(INVITE_URL, "_blank");
    expect(tab.opener).toBeNull();
    expect(result.current.state).toEqual({ status: "idle" });
  });

  it("hands over the invite link when the browser blocks the new tab", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    openMock.mockReturnValue(null);
    const { result } = renderJoin();

    await act(async () => result.current.join());

    expect(result.current.state).toEqual({ status: "blocked", url: INVITE_URL });
  });

  it("returns to idle when the blocked link is dismissed", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    openMock.mockReturnValue(null);
    const { result } = renderJoin();
    await act(async () => result.current.join());

    act(() => result.current.reset());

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
    expect(requestInviteMock).toHaveBeenCalledTimes(1);

    await act(async () => finish({ ok: true, url: INVITE_URL }));
    expect(openMock).toHaveBeenCalledTimes(1);
    expect(result.current.state).toEqual({ status: "idle" });
  });

  it.each([
    "TURNSTILE_FAILED",
    "RATE_LIMITED",
    "GROUP_NOT_AVAILABLE",
    "NETWORK",
    "UNKNOWN",
  ] as const)("reports %s without opening anything", async (reason) => {
    requestInviteMock.mockResolvedValue({ ok: false, reason });
    const { result } = renderJoin();

    await act(async () => result.current.join());

    expect(openMock).not.toHaveBeenCalled();
    expect(result.current.state).toEqual({ status: "error", reason });
  });

  it("reports a turnstile failure and skips the request when no token is issued", async () => {
    const { result } = renderJoin(() => Promise.reject(new Error("turnstile error")));

    await act(async () => result.current.join());

    expect(requestInviteMock).not.toHaveBeenCalled();
    expect(openMock).not.toHaveBeenCalled();
    expect(result.current.state).toEqual({ status: "error", reason: "TURNSTILE_FAILED" });
  });

  it("clears the error after a successful retry", async () => {
    requestInviteMock.mockResolvedValueOnce({ ok: false, reason: "NETWORK" });
    const { result } = renderJoin();
    await act(async () => result.current.join());
    expect(result.current.state).toEqual({ status: "error", reason: "NETWORK" });

    requestInviteMock.mockResolvedValueOnce({ ok: true, url: INVITE_URL });
    await act(async () => result.current.join());

    expect(openMock).toHaveBeenCalledWith(INVITE_URL, "_blank");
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
