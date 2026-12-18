import { useRef, useState } from "react";
import { requestInvite, type InviteFailure } from "@/services/invite";

export type JoinState =
  | { status: "idle" }
  | { status: "loading"; previous?: InviteFailure }
  | { status: "error"; reason: InviteFailure }
  | { status: "blocked"; url: string };

interface JoinInviteOptions {
  groupId: string;
  getToken: () => Promise<string>;
}

export function useJoinInvite({ groupId, getToken }: JoinInviteOptions) {
  const [state, setState] = useState<JoinState>({ status: "idle" });
  const inFlight = useRef(false);

  const open = (url: string) => {
    const tab = window.open(url, "_blank");
    if (!tab) {
      setState({ status: "blocked", url });
      return;
    }
    tab.opener = null;
    setState({ status: "idle" });
  };

  const run = async () => {
    let token: string;
    try {
      token = await getToken();
    } catch {
      setState({ status: "error", reason: "TURNSTILE_FAILED" });
      return;
    }

    const result = await requestInvite(groupId, token);
    if (!result.ok) {
      setState({ status: "error", reason: result.reason });
      return;
    }
    open(result.url);
  };

  const join = () => {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    setState((current) =>
      current.status === "error"
        ? { status: "loading", previous: current.reason }
        : { status: "loading" },
    );
    void run().finally(() => {
      inFlight.current = false;
    });
  };

  const reset = () => setState({ status: "idle" });

  return { state, join, reset };
}
