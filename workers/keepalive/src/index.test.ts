import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker, { type Env } from "./index";

const env: Env = {
  SUPABASE_URL: "https://project.supabase.test",
  SUPABASE_ANON_KEY: "anon-key",
};

const controller = {
  cron: "0 12 * * *",
  scheduledTime: 0,
} as ScheduledController;

function runScheduled(overrides: Partial<Env> = {}): Promise<void> {
  return worker.scheduled(controller, { ...env, ...overrides });
}

describe("keepalive worker", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockResolvedValue(new Response("[]", { status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it("issues a GET to the groups endpoint with the anon key", async () => {
    await runScheduled();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://project.supabase.test/rest/v1/groups?select=id&limit=1");
    expect(init?.method).toBe("GET");
    expect(init?.headers).toEqual({
      apikey: "anon-key",
      Authorization: "Bearer anon-key",
    });
  });

  it("tolerates a trailing slash on the Supabase URL", async () => {
    await runScheduled({ SUPABASE_URL: "https://project.supabase.test/" });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://project.supabase.test/rest/v1/groups?select=id&limit=1",
    );
  });

  it("resolves without logging an error on a 200", async () => {
    await expect(runScheduled()).resolves.toBeUndefined();
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([204, 401, 404, 500])("fails visibly on status %i", async (status) => {
    fetchMock.mockResolvedValue(new Response(null, { status }));

    await expect(runScheduled()).rejects.toThrow(String(status));
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it("fails visibly when the request itself fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("network down"));

    await expect(runScheduled()).rejects.toThrow("network down");
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["SUPABASE_URL", ""],
    ["SUPABASE_ANON_KEY", ""],
  ] as const)("fails without calling Supabase when %s is missing", async (key, value) => {
    await expect(runScheduled({ [key]: value })).rejects.toThrow(key);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledTimes(1);
  });
});
