import { useRef, useState } from "react";
import { requestInvite, type InviteFailure } from "@/services/invite";

export type JoinState =
  | { status: "idle" }
  | { status: "loading"; previous?: InviteFailure }
  | { status: "error"; reason: InviteFailure };

interface JoinInviteOptions {
  groupId: string;
  getToken: () => Promise<string>;
  loadingMessage: string;
}

function showMessage(tab: Window, message: string) {
  try {
    tab.document.title = message;
    tab.document.body.textContent = message;
  } catch {
    return;
  }
}

export function useJoinInvite({ groupId, getToken, loadingMessage }: JoinInviteOptions) {
  const [state, setState] = useState<JoinState>({ status: "idle" });
  const inFlight = useRef(false);

  const fail = (reason: InviteFailure, tab: Window | null) => {
    tab?.close();
    setState({ status: "error", reason });
  };

  const run = async (tab: Window) => {
    let token: string;
    try {
      token = await getToken();
    } catch {
      fail("TURNSTILE_FAILED", tab);
      return;
    }

    const result = await requestInvite(groupId, token);
    if (!result.ok) {
      fail(result.reason, tab);
      return;
    }

    tab.location.href = result.url;
    setState({ status: "idle" });
  };

  const join = () => {
    if (inFlight.current) {
      return;
    }

    const tab = window.open("", "_blank");
    if (!tab) {
      fail("UNKNOWN", null);
      return;
    }
    tab.opener = null;
    showMessage(tab, loadingMessage);

    inFlight.current = true;
    setState((current) =>
      current.status === "error"
        ? { status: "loading", previous: current.reason }
        : { status: "loading" },
    );
    void run(tab).finally(() => {
      inFlight.current = false;
    });
  };

  return { state, join };
}
