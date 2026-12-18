import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GroupsDataProvider } from "@/components/features/GroupsDataProvider/GroupsDataProvider";
import { GROUPS_CACHE_KEY } from "@/services/groupsPersister";
import { useGroups } from "@/hooks/groups";

const fetchMock = vi.hoisted(() => {
  const mock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", mock);
  return mock;
});

const NOW = new Date("2026-12-17T12:00:00.000Z");
const FOUR_MINUTES_MS = 240_000;
const TWO_MINUTES_MS = 120_000;

const row = (name: string) => ({
  id: `id-${name}`,
  kind: "group",
  category_id: "category-1",
  name,
  description: null,
  status: "active",
  is_official: false,
  listed_at: "2026-12-10T00:00:00.000Z",
  created_at: "2026-12-10T00:00:00.000Z",
  updated_at: "2026-12-10T00:00:00.000Z",
  categories: { id: "category-1", name: "Geral", sort_order: 1 },
});

const respondWith = (rows: unknown[]) =>
  fetchMock.mockImplementation(() =>
    Promise.resolve(
      new Response(JSON.stringify(rows), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    ),
  );

const failNetwork = () => fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

const wrapper = ({ children }: { children: ReactNode }) => (
  <GroupsDataProvider>{children}</GroupsDataProvider>
);

const persistedCache = () => window.sessionStorage.getItem(GROUPS_CACHE_KEY);

async function firstSessionCachesGroups(names: string[]) {
  respondWith(names.map(row));
  const first = renderHook(() => useGroups(), { wrapper });
  await waitFor(() => expect(first.result.current.status).toBe("ready"));
  await waitFor(() => expect(persistedCache()).not.toBeNull());
  first.unmount();
  fetchMock.mockClear();
}

const PERSIST_THROTTLE_SETTLE_MS = 300;

describe("useGroups", () => {
  beforeEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, PERSIST_THROTTLE_SETTLE_MS));
    window.sessionStorage.clear();
    fetchMock.mockReset();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is loading without cache, then ready with the fetched groups", async () => {
    respondWith([row("Alfa")]);

    const { result } = renderHook(() => useGroups(), { wrapper });

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current).toMatchObject({ groups: [{ name: "Alfa" }] });
  });

  it("fails without cache when the request fails", async () => {
    failNetwork();

    const { result } = renderHook(() => useGroups(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe("failed"));
  });

  it("serves a fresh cache without touching the network", async () => {
    await firstSessionCachesGroups(["Alfa"]);
    vi.setSystemTime(NOW.getTime() + TWO_MINUTES_MS);

    const { result } = renderHook(() => useGroups(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current).toMatchObject({ groups: [{ name: "Alfa" }] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows an expired cache while refreshing, then replaces it silently", async () => {
    await firstSessionCachesGroups(["Alfa"]);
    vi.setSystemTime(NOW.getTime() + FOUR_MINUTES_MS);
    let release: () => void = () => undefined;
    fetchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = () =>
            resolve(
              new Response(JSON.stringify([row("Beta")]), {
                status: 200,
                headers: { "content-type": "application/json" },
              }),
            );
        }),
    );

    const { result } = renderHook(() => useGroups(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe("refreshing"));
    expect(result.current).toMatchObject({ groups: [{ name: "Alfa" }] });
    release();
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current).toMatchObject({ groups: [{ name: "Beta" }] });
  });

  it("keeps the cached data and reports the error when revalidation fails", async () => {
    await firstSessionCachesGroups(["Alfa"]);
    vi.setSystemTime(NOW.getTime() + FOUR_MINUTES_MS);
    failNetwork();

    const { result } = renderHook(() => useGroups(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe("stale"));
    expect(result.current).toMatchObject({
      groups: [{ name: "Alfa" }],
      error: expect.any(Error),
    });
  });

  it("recovers from a stale state when retry succeeds", async () => {
    await firstSessionCachesGroups(["Alfa"]);
    vi.setSystemTime(NOW.getTime() + FOUR_MINUTES_MS);
    failNetwork();
    const { result } = renderHook(() => useGroups(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("stale"));
    respondWith([row("Beta")]);

    await act(async () => {
      await result.current.retry();
    });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current).toMatchObject({ groups: [{ name: "Beta" }] });
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["a payload of the wrong shape", JSON.stringify({ clientState: { queries: "nope" } })],
    [
      "groups that carry an invite code",
      JSON.stringify({
        timestamp: NOW.getTime(),
        buster: "",
        clientState: {
          mutations: [],
          queries: [
            {
              queryKey: ["groups"],
              queryHash: '["groups"]',
              state: {
                data: [{ ...row("Alfa"), invite_code: "abcdefghijklmnopqrstu" }],
                dataUpdateCount: 1,
                dataUpdatedAt: NOW.getTime(),
                error: null,
                errorUpdateCount: 0,
                errorUpdatedAt: 0,
                fetchFailureCount: 0,
                fetchFailureReason: null,
                fetchMeta: null,
                isInvalidated: false,
                status: "success",
                fetchStatus: "idle",
              },
            },
          ],
        },
      }),
    ],
  ])("discards a cache with %s and behaves as no cache", async (_label, raw) => {
    window.sessionStorage.setItem(GROUPS_CACHE_KEY, raw);
    respondWith([row("Fresh")]);

    const { result } = renderHook(() => useGroups(), { wrapper });

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current).toMatchObject({ groups: [{ name: "Fresh" }] });
  });

  it("selects explicit columns and never requests invite_code", async () => {
    respondWith([row("Alfa")]);

    const { result } = renderHook(() => useGroups(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));

    const requested = String(fetchMock.mock.calls[0]?.[0]);
    expect(requested).toContain("/rest/v1/groups");
    expect(requested).toContain("categories");
    expect(requested).toContain("limit=1000");
    expect(requested).not.toContain("invite_code");
    expect(requested).not.toContain("select=*");
  });

  it("never persists an invite code", async () => {
    await firstSessionCachesGroups(["Alfa"]);

    expect(persistedCache()).not.toContain("invite_code");
  });

  it("rejects a response that leaks an invite code instead of keeping it", async () => {
    respondWith([{ ...row("Alfa"), invite_code: "abcdefghijklmnopqrstu" }]);

    const { result } = renderHook(() => useGroups(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe("failed"));
    expect(persistedCache() ?? "").not.toContain("abcdefghijklmnopqrstu");
  });
});
