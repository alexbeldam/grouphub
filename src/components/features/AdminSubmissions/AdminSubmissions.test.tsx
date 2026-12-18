import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminSubmissions } from "@/components/features/AdminSubmissions/AdminSubmissions";
import { Toaster } from "@/components/ui/sonner";
import { DEFERRED_ACTION_DELAY_MS, DeferredActionProvider } from "@/hooks/deferredActions";
import { ADMIN_COUNTS_QUERY_KEY, type PendingCounts } from "@/services/adminCounts";
import { AdminActionError } from "@/services/adminGroups";
import type { AdminSubmission } from "@/types/domain";
import { makeSubmission } from "@/utils/testFactories";
import "@/i18n";

const mocks = vi.hoisted(() => ({
  fetchPendingSubmissions: vi.fn(),
  approveSubmission: vi.fn(),
  dismissSubmission: vi.fn(),
}));

vi.mock("@/services/adminSubmissions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminSubmissions")>()),
  ...mocks,
}));

const onSessionExpired = vi.fn();

const FIRST = makeSubmission({
  id: "s1",
  groupName: "Calculo 1 Turma A",
  createdAt: "2026-12-01T15:00:00.000Z",
});
const CHANNEL = makeSubmission({
  id: "s2",
  kind: "channel",
  groupName: "Canal de Fisica",
  categoryName: null,
  suggestedCategoryName: "Fisica Moderna",
  createdAt: "2026-12-05T15:00:00.000Z",
});
const IDEA = makeSubmission({
  id: "s3",
  suggestionType: "group_idea",
  groupName: "Ideia de Monitoria",
  description: "Um grupo para organizar monitorias entre os cursos",
  inviteCode: null,
  contactWhatsapp: null,
  isContactConsented: false,
  createdAt: "2026-12-09T15:00:00.000Z",
});

let queryClient: QueryClient;

function renderQueue(submissions: AdminSubmission[] = [FIRST, CHANNEL, IDEA]) {
  mocks.fetchPendingSubmissions.mockResolvedValue(submissions);
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
  queryClient.setQueryData<PendingCounts>(ADMIN_COUNTS_QUERY_KEY, {
    submissions: submissions.length,
    reports: 0,
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DeferredActionProvider>
          <AdminSubmissions onSessionExpired={onSessionExpired} />
        </DeferredActionProvider>
        <Toaster />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function cardNames(): string[] {
  return screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent ?? "");
}

function cardOf(name: string): HTMLElement {
  const card = screen.getByRole("heading", { level: 3, name }).closest("li");
  if (!card) {
    throw new Error(`no card for ${name}`);
  }
  return card;
}

function advance(ms: number) {
  return act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function setupUser() {
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
  mocks.approveSubmission.mockResolvedValue(undefined);
  mocks.dismissSubmission.mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  onSessionExpired.mockReset();
});

describe("list", () => {
  it("shows the count line and the oldest submission first", async () => {
    renderQueue();

    expect(await screen.findByText("3 pedidos pendentes")).toBeInTheDocument();
    expect(cardNames()).toEqual(["Calculo 1 Turma A", "Canal de Fisica", "Ideia de Monitoria"]);
  });

  it("uses the singular for a single pending submission", async () => {
    renderQueue([FIRST]);

    expect(await screen.findByText("1 pedido pendente")).toBeInTheDocument();
  });

  it("flips the order on request and flips it back", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(screen.getByRole("button", { name: "Mais antigos primeiro" }));
    expect(cardNames()).toEqual(["Ideia de Monitoria", "Canal de Fisica", "Calculo 1 Turma A"]);

    await user.click(screen.getByRole("button", { name: "Mais recentes primeiro" }));
    expect(cardNames()).toEqual(["Calculo 1 Turma A", "Canal de Fisica", "Ideia de Monitoria"]);
  });

  it("marks type, channel and a category that does not exist yet", async () => {
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    const existing = within(cardOf("Calculo 1 Turma A"));
    expect(existing.getByText("Grupo existente")).toBeInTheDocument();
    expect(existing.getByText("Calculo")).toBeInTheDocument();
    expect(existing.queryByText("Canal")).not.toBeInTheDocument();

    const channel = within(cardOf("Canal de Fisica"));
    expect(channel.getByText("Canal")).toBeInTheDocument();
    expect(channel.getByText("Nova categoria: Fisica Moderna")).toBeInTheDocument();

    expect(within(cardOf("Ideia de Monitoria")).getByText("Ideia de grupo")).toBeInTheDocument();
  });

  it("labels the contact by type and handles an idea without a number", async () => {
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    expect(within(cardOf("Calculo 1 Turma A")).getByText("Contato do admin")).toBeInTheDocument();
    const idea = within(cardOf("Ideia de Monitoria"));
    expect(idea.getByText("Sem número informado.")).toBeInTheDocument();
    expect(idea.queryByRole("link", { name: /Abrir conversa/ })).not.toBeInTheDocument();
  });

  it("reveals the details with the invite link built from the kind", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(
      within(cardOf("Canal de Fisica")).getByRole("button", { name: "Ver detalhes" }),
    );

    const link = within(cardOf("Canal de Fisica")).getByRole("link", {
      name: "Testar o link de convite abcdefghijklmnopqrstuv (abre em outra aba)",
    });
    expect(link).toHaveAttribute("href", "https://whatsapp.com/channel/abcdefghijklmnopqrstuv");
    expect(within(cardOf("Canal de Fisica")).getByText("05/12/2026")).toBeInTheDocument();
  });

  it("offers Approve only for existing groups", async () => {
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    expect(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }),
    ).toBeInTheDocument();
    expect(
      within(cardOf("Ideia de Monitoria")).queryByRole("button", { name: "Aprovar" }),
    ).not.toBeInTheDocument();
    expect(
      within(cardOf("Ideia de Monitoria")).getByRole("button", { name: "Encerrar ideia" }),
    ).toBeInTheDocument();
    expect(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Descartar pedido" }),
    ).toBeInTheDocument();
  });
});

describe("approve", () => {
  it("removes the card at once and sends nothing during the 8 seconds", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS - 2000);

    expect(
      screen.queryByRole("heading", { level: 3, name: "Calculo 1 Turma A" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Aprovado.")).toBeInTheDocument();
    expect(mocks.approveSubmission).not.toHaveBeenCalled();
  });

  it("sends one approve_submission call with is_official false by default", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(mocks.approveSubmission).toHaveBeenCalledTimes(1);
    expect(mocks.approveSubmission).toHaveBeenCalledWith("s1", false);
  });

  it("sends is_official true when the Nosso switch was on at tap", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    const card = within(cardOf("Calculo 1 Turma A"));
    await user.click(card.getByRole("switch", { name: /Nosso/ }));
    await user.click(card.getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(mocks.approveSubmission).toHaveBeenCalledWith("s1", true);
  });

  it("restores the card in place on Undo and never sends", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Canal de Fisica")).getByRole("button", { name: "Aprovar" }));
    expect(cardNames()).toEqual(["Calculo 1 Turma A", "Ideia de Monitoria"]);
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await advance(DEFERRED_ACTION_DELAY_MS * 2);

    expect(cardNames()).toEqual(["Calculo 1 Turma A", "Canal de Fisica", "Ideia de Monitoria"]);
    expect(mocks.approveSubmission).not.toHaveBeenCalled();
  });

  it("restores the card at its place in the newest-first order too", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");
    await user.click(screen.getByRole("button", { name: "Mais antigos primeiro" }));

    await user.click(within(cardOf("Canal de Fisica")).getByRole("button", { name: "Aprovar" }));
    await user.click(screen.getByRole("button", { name: "Desfazer" }));

    expect(cardNames()).toEqual(["Ideia de Monitoria", "Canal de Fisica", "Calculo 1 Turma A"]);
  });

  it("keeps two quick approvals independent", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await user.click(within(cardOf("Canal de Fisica")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(mocks.approveSubmission.mock.calls.map(([id]) => id).sort()).toEqual(["s1", "s2"]);
  });

  it("drops the card and decrements the cached count after the send", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(cardNames()).toEqual(["Canal de Fisica", "Ideia de Monitoria"]);
    expect(queryClient.getQueryData<PendingCounts>(ADMIN_COUNTS_QUERY_KEY)?.submissions).toBe(2);
  });

  it("returns the card with the mapped message when the category already exists", async () => {
    mocks.approveSubmission.mockRejectedValue(new AdminActionError("CATEGORY_EXISTS"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(within(cardOf("Calculo 1 Turma A")).getByRole("alert")).toHaveTextContent(
      "Já existe uma categoria com esse nome.",
    );
    expect(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }),
    ).toBeEnabled();
  });

  it("returns the card with the invite message when the code is already in use", async () => {
    mocks.approveSubmission.mockRejectedValue(new AdminActionError("INVITE_CODE_IN_USE"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(within(cardOf("Calculo 1 Turma A")).getByRole("alert")).toHaveTextContent(
      "Este código de convite já está em uso por outro grupo.",
    );
  });

  it("falls back to the generic message for an unknown failure", async () => {
    mocks.approveSubmission.mockRejectedValue(new Error("boom"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(within(cardOf("Calculo 1 Turma A")).getByRole("alert")).toHaveTextContent(
      "Não foi possível concluir. O item continua na fila. Tente de novo.",
    );
  });

  it("replaces the card with a neutral notice when another admin handled it first", async () => {
    mocks.approveSubmission.mockRejectedValue(new AdminActionError("NOT_FOUND"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Aprovar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(
      screen.queryByRole("heading", { level: 3, name: "Calculo 1 Turma A" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Este pedido já foi tratado por outra pessoa. A fila foi atualizada."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(
      screen.queryByText("Este pedido já foi tratado por outra pessoa. A fila foi atualizada."),
    ).not.toBeInTheDocument();
  });
});

describe("dismiss", () => {
  it("asks first and never calls the server before the confirmation", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Descartar pedido" }),
    );

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Descartar este pedido?")).toBeInTheDocument();
    expect(
      within(dialog).getByText("O pedido e o número de WhatsApp dele serão apagados para sempre."),
    ).toBeInTheDocument();
    expect(mocks.dismissSubmission).not.toHaveBeenCalled();
  });

  it("leaves the card untouched when cancelled", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Descartar pedido" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancelar" }),
    );

    expect(mocks.dismissSubmission).not.toHaveBeenCalled();
    expect(cardNames()).toEqual(["Calculo 1 Turma A", "Canal de Fisica", "Ideia de Monitoria"]);
  });

  it("deletes through the RPC on confirmation and removes the card", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Descartar pedido" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Descartar" }),
    );

    await waitFor(() => expect(mocks.dismissSubmission).toHaveBeenCalledWith("s1"));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { level: 3, name: "Calculo 1 Turma A" }),
      ).not.toBeInTheDocument(),
    );
    expect(queryClient.getQueryData<PendingCounts>(ADMIN_COUNTS_QUERY_KEY)?.submissions).toBe(2);
    expect(await screen.findByText("Pedido descartado.")).toBeInTheDocument();
  });

  it("uses the idea wording for a group idea", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(
      within(cardOf("Ideia de Monitoria")).getByRole("button", { name: "Encerrar ideia" }),
    );

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Encerrar esta ideia?")).toBeInTheDocument();
    expect(
      within(dialog).getByText("A ideia e o número de WhatsApp dela serão apagados para sempre."),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Encerrar" }));

    await waitFor(() => expect(mocks.dismissSubmission).toHaveBeenCalledWith("s3"));
    expect(await screen.findByText("Ideia encerrada.")).toBeInTheDocument();
  });

  it("keeps the card with an alert when the delete fails", async () => {
    mocks.dismissSubmission.mockRejectedValue(new AdminActionError("INTERNAL_ERROR"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Descartar pedido" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Descartar" }),
    );

    expect(await within(cardOf("Calculo 1 Turma A")).findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir. O item continua na fila. Tente de novo.",
    );
  });

  it("replaces the card with the neutral notice when it was already handled", async () => {
    mocks.dismissSubmission.mockRejectedValue(new AdminActionError("NOT_FOUND"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    await user.click(
      within(cardOf("Calculo 1 Turma A")).getByRole("button", { name: "Descartar pedido" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Descartar" }),
    );

    expect(
      await screen.findByText(
        "Este pedido já foi tratado por outra pessoa. A fila foi atualizada.",
      ),
    ).toBeInTheDocument();
  });
});

describe("states", () => {
  it("shows the empty state", async () => {
    renderQueue([]);

    expect(await screen.findByText("Nenhum pedido pendente.")).toBeInTheDocument();
    expect(
      screen.getByText("Quando alguém enviar um grupo ou uma ideia, o pedido aparece aqui."),
    ).toBeInTheDocument();
  });

  it("shows a loading skeleton before the first data", () => {
    mocks.fetchPendingSubmissions.mockReturnValue(new Promise(() => undefined));
    queryClient = new QueryClient();
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DeferredActionProvider>
            <AdminSubmissions onSessionExpired={onSessionExpired} />
          </DeferredActionProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
  });

  it("shows a retry panel when the first load fails", async () => {
    mocks.fetchPendingSubmissions.mockRejectedValueOnce(new AdminActionError("NETWORK"));
    const user = setupUser();
    renderQueue();

    expect(await screen.findByText("Não foi possível carregar a fila")).toBeInTheDocument();
    expect(screen.getByText("Verifique sua conexão e tente de novo.")).toBeInTheDocument();
    mocks.fetchPendingSubmissions.mockResolvedValue([FIRST]);
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("1 pedido pendente")).toBeInTheDocument();
  });

  it("warns that data may be stale when a refresh fails while data is shown", async () => {
    renderQueue();
    await screen.findByText("3 pedidos pendentes");

    mocks.fetchPendingSubmissions.mockRejectedValue(new AdminActionError("NETWORK"));
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "submissions"] });
    });

    expect(
      await screen.findByText(
        "Os dados podem estar desatualizados. Não foi possível atualizar a fila agora.",
      ),
    ).toBeInTheDocument();
    expect(cardNames()).toHaveLength(3);
  });

  it("reports an expired session to the shell", async () => {
    const { AdminSessionExpiredError } = await import("@/services/adminCounts");
    mocks.fetchPendingSubmissions.mockRejectedValueOnce(new AdminSessionExpiredError());
    renderQueue();

    await waitFor(() => expect(onSessionExpired).toHaveBeenCalled());
  });
});
