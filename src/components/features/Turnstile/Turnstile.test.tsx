import { render } from "@testing-library/react";
import { createRef, useImperativeHandle, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TurnstileSiteKeyContext } from "@/hooks/turnstileSiteKey";
import { Turnstile, type TurnstileHandle } from "@/components/features/Turnstile/Turnstile";

interface WidgetProps {
  siteKey: string;
  options?: { execution?: string; appearance?: string };
  onSuccess?: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
  ref?: Ref<unknown>;
}

const widget = vi.hoisted(() => ({
  props: null as WidgetProps | null,
  reset: vi.fn(),
}));

vi.mock("@marsidev/react-turnstile", () => ({
  Turnstile: function FakeTurnstile(props: WidgetProps) {
    widget.props = props;
    useImperativeHandle(props.ref, () => ({ reset: widget.reset }));
    return <div data-testid='widget' />;
  },
}));

beforeEach(() => {
  vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "site-key");
  widget.props = null;
  widget.reset.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function renderTurnstile(siteKey?: string) {
  const ref = createRef<TurnstileHandle>();
  render(
    <TurnstileSiteKeyContext.Provider value={siteKey ?? null}>
      <Turnstile ref={ref} />
    </TurnstileSiteKeyContext.Provider>,
  );
  return ref;
}

const solve = (token: string) => widget.props?.onSuccess?.(token);

describe("Turnstile", () => {
  it("renders the widget with the configured site key and solves on render", () => {
    renderTurnstile();

    expect(widget.props?.siteKey).toBe("site-key");
    expect(widget.props?.options?.execution).toBeUndefined();
    expect(widget.props?.options?.appearance).toBe("interaction-only");
  });

  it("renders the widget with an site key provided by context instead of the configured one", () => {
    renderTurnstile("override-key");

    expect(widget.props?.siteKey).toBe("override-key");
  });

  it("hands out a token solved before the request without waiting", async () => {
    const ref = renderTurnstile();
    solve("token-1");

    await expect(ref.current?.getToken()).resolves.toBe("token-1");
  });

  it("resets after handing out a token so the next one is prefetched", async () => {
    const ref = renderTurnstile();
    solve("token-1");

    await ref.current?.getToken();

    expect(widget.reset).toHaveBeenCalledTimes(1);
  });

  it("never hands out the same token twice", async () => {
    const ref = renderTurnstile();
    solve("token-1");
    await ref.current?.getToken();

    const second = ref.current?.getToken();
    solve("token-2");

    await expect(second).resolves.toBe("token-2");
  });

  it("waits for the widget when no token is ready yet, then prefetches the next", async () => {
    const ref = renderTurnstile();

    const pending = ref.current?.getToken();
    solve("token-1");

    await expect(pending).resolves.toBe("token-1");
    expect(widget.reset).toHaveBeenCalledTimes(1);
  });

  it("drops an expired token and waits for a fresh one", async () => {
    const ref = renderTurnstile();
    solve("old");
    widget.props?.onExpire?.();

    const pending = ref.current?.getToken();
    solve("fresh");

    await expect(pending).resolves.toBe("fresh");
  });

  it("rejects a waiting request when the widget reports an error", async () => {
    const ref = renderTurnstile();

    const pending = ref.current?.getToken();
    widget.props?.onError?.();

    await expect(pending).rejects.toThrow("turnstile");
  });

  it("restarts the widget when asked for a token after an error", async () => {
    const ref = renderTurnstile();
    widget.props?.onError?.();

    const pending = ref.current?.getToken();
    expect(widget.reset).toHaveBeenCalledTimes(1);
    solve("token-1");

    await expect(pending).resolves.toBe("token-1");
  });
});
