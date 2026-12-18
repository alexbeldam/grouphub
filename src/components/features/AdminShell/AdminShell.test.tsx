import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { MemoryRouter } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { AdminShell } from "@/components/features/AdminShell/AdminShell";
import { DeferredActionProvider, useDeferredActions } from "@/hooks/deferredActions";

const counts = vi.hoisted(() => ({ fetchPendingCounts: vi.fn() }));

vi.mock("@/services/adminCounts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminCounts")>()),
  ...counts,
}));

function renderShell(onExpired = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/admin/groups"]}>
          <AdminShell onSignOut={vi.fn()} onSessionExpired={onExpired}>
            <p>content</p>
          </AdminShell>
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );
  return { client, onExpired };
}

function ScheduleSubmission() {
  const { schedule } = useDeferredActions();

  return (
    <button
      type='button'
      onClick={() =>
        schedule({
          id: "s1",
          scope: "submissions",
          message: "Aprovado.",
          run: () => Promise.resolve(),
          onFailure: vi.fn(),
        })
      }
    >
      agendar
    </button>
  );
}

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("AdminShell pending counts", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    counts.fetchPendingCounts.mockReset();
    counts.fetchPendingCounts.mockResolvedValue({ submissions: 7, reports: 0 });
  });

  afterEach(() => {
    setVisibility("visible");
    vi.useRealTimers();
  });

  it("names each tab with its count and omits the count at zero", async () => {
    renderShell();

    expect(
      await screen.findByRole("link", { name: "Submissões, 7 pendentes" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Problemas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Grupos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Categorias" })).toBeInTheDocument();
  });

  it("drops the badge by one while a submission action is pending and restores it on undo", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={["/admin/submissions"]}>
            <DeferredActionProvider>
              <AdminShell onSignOut={vi.fn()} onSessionExpired={vi.fn()}>
                <ScheduleSubmission />
              </AdminShell>
            </DeferredActionProvider>
            <Toaster />
          </MemoryRouter>
        </QueryClientProvider>
      </ThemeProvider>,
    );
    await screen.findByRole("link", { name: "Submissões, 7 pendentes" });

    fireEvent.click(screen.getByRole("button", { name: "agendar" }));
    expect(
      await screen.findByRole("link", { name: "Submissões, 6 pendentes" }),
    ).toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    expect(
      await screen.findByRole("link", { name: "Submissões, 7 pendentes" }),
    ).toBeInTheDocument();
  });

  it("caps the visible badge at 99+", async () => {
    counts.fetchPendingCounts.mockResolvedValue({ submissions: 120, reports: 100 });

    renderShell();

    expect(
      await screen.findByRole("link", { name: "Submissões, 120 pendentes" }),
    ).toHaveTextContent("99+");
  });

  it("marks the active tab and keeps every tab target at least 44px", async () => {
    renderShell();

    const groups = await screen.findByRole("link", { name: "Grupos" });
    expect(groups).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Problemas" })).not.toHaveAttribute("aria-current");
    screen
      .getAllByRole("link", { name: /^(Submissões|Problemas|Grupos|Categorias)/ })
      .forEach((tab) => {
        expect(tab).toHaveClass("min-h-14", "min-w-11");
      });
  });

  it("refetches every 60 seconds", async () => {
    renderShell();
    await screen.findByRole("link", { name: "Submissões, 7 pendentes" });
    expect(counts.fetchPendingCounts).toHaveBeenCalledTimes(1);

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(counts.fetchPendingCounts).toHaveBeenCalledTimes(2);
  });

  it("refetches when the window regains focus", async () => {
    renderShell();
    await screen.findByRole("link", { name: "Submissões, 7 pendentes" });
    await act(() => vi.advanceTimersByTimeAsync(1));

    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      setVisibility("visible");
    });

    await waitFor(() => expect(counts.fetchPendingCounts.mock.calls.length).toBeGreaterThan(1));
  });

  it("does not poll while the page is hidden", async () => {
    renderShell();
    await screen.findByRole("link", { name: "Submissões, 7 pendentes" });
    act(() => setVisibility("hidden"));
    const before = counts.fetchPendingCounts.mock.calls.length;

    await act(() => vi.advanceTimersByTimeAsync(180_000));

    expect(counts.fetchPendingCounts).toHaveBeenCalledTimes(before);
  });

  it("keeps the previous badge on screen while a refetch is in flight", async () => {
    renderShell();
    await screen.findByRole("link", { name: "Submissões, 7 pendentes" });
    counts.fetchPendingCounts.mockReturnValue(new Promise(() => {}));

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(screen.getByRole("link", { name: "Submissões, 7 pendentes" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Atualizando" })).toBeInTheDocument();
  });

  it("keeps the last counts when a refresh fails", async () => {
    renderShell();
    await screen.findByRole("link", { name: "Submissões, 7 pendentes" });
    counts.fetchPendingCounts.mockRejectedValue(new Error("offline"));

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(screen.getByRole("link", { name: "Submissões, 7 pendentes" })).toBeInTheDocument();
  });
});
