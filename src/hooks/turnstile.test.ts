import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TurnstileHandle } from "@/components/features/Turnstile/Turnstile";
import { useFormTurnstile } from "./turnstile";

function attach(
  result: { current: ReturnType<typeof useFormTurnstile> },
  getToken: TurnstileHandle["getToken"],
) {
  result.current.ref.current = { getToken };
}

describe("useFormTurnstile", () => {
  it("starts idle", () => {
    const { result } = renderHook(() => useFormTurnstile());

    expect(result.current.status).toBe("idle");
  });

  it("asks the widget for a token on every attempt", async () => {
    const { result } = renderHook(() => useFormTurnstile());
    const getToken = vi.fn().mockResolvedValueOnce("token-1").mockResolvedValueOnce("token-2");
    attach(result, getToken);

    let first: string | null = null;
    let second: string | null = null;
    await act(async () => {
      first = await result.current.acquire();
    });
    await act(async () => {
      second = await result.current.acquire();
    });

    expect(first).toBe("token-1");
    expect(second).toBe("token-2");
    expect(getToken).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("idle");
  });

  it("is loading while the token is pending", async () => {
    const { result } = renderHook(() => useFormTurnstile());
    let resolveToken: (token: string) => void = () => {};
    attach(result, () => new Promise<string>((resolve) => (resolveToken = resolve)));

    let pending: Promise<string | null> = Promise.resolve(null);
    act(() => {
      pending = result.current.acquire();
    });
    expect(result.current.status).toBe("loading");

    await act(async () => {
      resolveToken("token");
      await pending;
    });
    expect(result.current.status).toBe("idle");
  });

  it("reports failed and returns null when the widget errors, then recovers on the next attempt", async () => {
    const { result } = renderHook(() => useFormTurnstile());
    const getToken = vi
      .fn()
      .mockRejectedValueOnce(new Error("turnstile error"))
      .mockResolvedValueOnce("token-2");
    attach(result, getToken);

    let failed: string | null = "unset";
    await act(async () => {
      failed = await result.current.acquire();
    });
    expect(failed).toBeNull();
    expect(result.current.status).toBe("failed");

    let recovered: string | null = null;
    await act(async () => {
      recovered = await result.current.acquire();
    });
    expect(recovered).toBe("token-2");
    expect(result.current.status).toBe("idle");
  });

  it("fails when no widget is mounted", async () => {
    const { result } = renderHook(() => useFormTurnstile());

    let token: string | null = "unset";
    await act(async () => {
      token = await result.current.acquire();
    });

    expect(token).toBeNull();
    expect(result.current.status).toBe("failed");
  });
});
