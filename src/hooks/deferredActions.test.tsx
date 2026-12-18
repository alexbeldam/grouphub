import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { toast } from "sonner";
import { MemoryRouter, Link } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/sonner";
import {
  DEFERRED_ACTION_DELAY_MS,
  DeferredActionProvider,
  useDeferredActions,
  usePendingCount,
} from "@/hooks/deferredActions";
import "@/i18n";

const ITEMS = ["a", "b"] as const;
const TOAST_EXIT_MS = 5000;

const run = vi.hoisted(() => vi.fn());
const onFailure = vi.hoisted(() => vi.fn());

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

function Harness() {
  const { schedule, pendingIds } = useDeferredActions();
  const pendingInScope = usePendingCount("fila");

  return (
    <div>
      <p>pendentes {pendingInScope}</p>
      <ul aria-label='fila'>
        {ITEMS.filter((id) => !pendingIds.has(id)).map((id) => (
          <li key={id}>item {id}</li>
        ))}
      </ul>
      {ITEMS.map((id) => (
        <button
          key={id}
          type='button'
          onClick={() =>
            schedule({
              id,
              scope: "fila",
              message: `Feito ${id}.`,
              run: () => run(id),
              onFailure,
            })
          }
        >
          Agir {id}
        </button>
      ))}
      <Link to='/outra'>Trocar de rota</Link>
    </div>
  );
}

function renderEngine() {
  return render(
    <MemoryRouter>
      <DeferredActionProvider>
        <Harness />
      </DeferredActionProvider>
      <Toaster />
    </MemoryRouter>,
  );
}

async function advance(ms: number) {
  const step = 250;
  for (let elapsed = 0; elapsed < ms; elapsed += step) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(Math.min(step, ms - elapsed));
    });
  }
  if (ms === 0) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
  }
}

async function click(element: HTMLElement) {
  act(() => {
    fireEvent.click(element);
  });
  await advance(0);
}

beforeEach(() => {
  vi.useFakeTimers();
  stubReducedMotion(false);
  run.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  act(() => {
    toast.dismiss();
  });
  vi.useRealTimers();
  vi.unstubAllGlobals();
  run.mockReset();
  onFailure.mockReset();
});

describe("schedule", () => {
  it("hides the item at once and sends nothing before the delay", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await advance(DEFERRED_ACTION_DELAY_MS - 1);

    expect(screen.queryByText("item a")).not.toBeInTheDocument();
    expect(screen.getByText("item b")).toBeInTheDocument();
    expect(run).not.toHaveBeenCalled();
  });

  it("sends exactly once when the delay elapses and removes the toast", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    expect(screen.getByText("Feito a.")).toBeInTheDocument();
    await advance(DEFERRED_ACTION_DELAY_MS);
    await advance(TOAST_EXIT_MS);

    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith("a");
    expect(screen.queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
  });

  it("shows a countdown that ticks down each second", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    expect(screen.getByText("8s")).toBeInTheDocument();
    await advance(1000);

    expect(screen.getByText("7s")).toBeInTheDocument();
  });

  it("shows the progress bar by default and hides it under reduced motion", async () => {
    const { unmount } = renderEngine();
    await click(screen.getByRole("button", { name: "Agir a" }));
    expect(screen.getByTestId("undo-progress")).toBeInTheDocument();
    unmount();
    act(() => {
      toast.dismiss();
    });

    stubReducedMotion(true);
    renderEngine();
    await click(screen.getByRole("button", { name: "Agir a" }));

    expect(screen.queryByTestId("undo-progress")).not.toBeInTheDocument();
    expect(screen.getByText("8s")).toBeInTheDocument();
  });
});

describe("pending count", () => {
  it("counts pending actions of a scope and drops them on undo and after the send", async () => {
    renderEngine();
    expect(screen.getByText("pendentes 0")).toBeInTheDocument();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await click(screen.getByRole("button", { name: "Agir b" }));
    expect(screen.getByText("pendentes 2")).toBeInTheDocument();

    const toastOfA = screen.getByText("Feito a.").closest("li");
    expect(toastOfA).not.toBeNull();
    await click(within(toastOfA as HTMLElement).getByRole("button", { name: "Desfazer" }));
    expect(screen.getByText("pendentes 1")).toBeInTheDocument();

    await advance(DEFERRED_ACTION_DELAY_MS);
    expect(screen.getByText("pendentes 0")).toBeInTheDocument();
  });

  it("is zero outside a provider", () => {
    function Probe() {
      return <p>pendentes {usePendingCount("fila")}</p>;
    }
    render(<Probe />);

    expect(screen.getByText("pendentes 0")).toBeInTheDocument();
  });
});

describe("undo", () => {
  it("restores the item and never sends", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await click(screen.getByRole("button", { name: "Desfazer" }));
    await advance(DEFERRED_ACTION_DELAY_MS * 2);

    expect(screen.getByText("item a")).toBeInTheDocument();
    expect(run).not.toHaveBeenCalled();
  });

  it("is not offered once the action was sent", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await advance(DEFERRED_ACTION_DELAY_MS);
    await advance(TOAST_EXIT_MS);

    expect(screen.queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
  });
});

describe("several pending actions", () => {
  it("keeps one toast and one call per action, each undoable on its own", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await click(screen.getByRole("button", { name: "Agir b" }));
    expect(screen.getAllByRole("button", { name: "Desfazer" })).toHaveLength(2);

    const toastOfA = screen.getByText("Feito a.").closest("li");
    expect(toastOfA).not.toBeNull();
    await click(within(toastOfA as HTMLElement).getByRole("button", { name: "Desfazer" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith("b");
    expect(screen.getByText("item a")).toBeInTheDocument();
  });

  it("sends both when neither is undone", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await click(screen.getByRole("button", { name: "Agir b" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(run.mock.calls.map(([id]) => id).sort()).toEqual(["a", "b"]);
  });
});

describe("leaving", () => {
  it("flushes every pending action once when the route changes", async () => {
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await click(screen.getByRole("button", { name: "Agir b" }));
    await click(screen.getByRole("link", { name: "Trocar de rota" }));
    await advance(DEFERRED_ACTION_DELAY_MS * 2);

    expect(run).toHaveBeenCalledTimes(2);
  });

  it("flushes every pending action once when the provider unmounts", async () => {
    const { unmount } = renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await click(screen.getByRole("button", { name: "Agir b" }));
    unmount();
    await advance(DEFERRED_ACTION_DELAY_MS * 2);

    expect(run).toHaveBeenCalledTimes(2);
  });

  it("sends nothing when the page is being closed", async () => {
    const { unmount } = renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    unmount();
    await advance(DEFERRED_ACTION_DELAY_MS * 2);

    expect(run).not.toHaveBeenCalled();
  });
});

describe("failure", () => {
  it("restores the item and reports the error", async () => {
    const failure = new Error("boom");
    run.mockRejectedValue(failure);
    renderEngine();

    await click(screen.getByRole("button", { name: "Agir a" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(onFailure).toHaveBeenCalledWith(failure);
    expect(screen.getByText("item a")).toBeInTheDocument();
  });
});
