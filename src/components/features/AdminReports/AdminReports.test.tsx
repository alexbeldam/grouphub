import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminReports } from "@/components/features/AdminReports/AdminReports";
import { Toaster } from "@/components/ui/sonner";
import { DEFERRED_ACTION_DELAY_MS, DeferredActionProvider } from "@/hooks/deferredActions";
import { ADMIN_COUNTS_QUERY_KEY, type PendingCounts } from "@/services/adminCounts";
import { AdminActionError } from "@/services/adminGroups";
import type { AdminReport } from "@/types/domain";
import { makeReport, makeReportTarget } from "@/utils/testFactories";
import "@/i18n";

const mocks = vi.hoisted(() => ({
  fetchPendingReports: vi.fn(),
  resolveReport: vi.fn(),
}));

vi.mock("@/services/adminReports", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminReports")>()),
  ...mocks,
}));

const onSessionExpired = vi.fn();
const NEW_CODE = "nnnnnnnnnnnnnnnnnnnnnn";
const OLD_CODE = "oooooooooooooooooooooo";

const ALPHA = makeReportTarget({
  id: "alpha",
  name: "Calculo 1 Turma A",
  inviteCode: OLD_CODE,
  categoryName: "Calculo",
});
const BETA = makeReportTarget({
  id: "beta",
  name: "Canal de Fisica",
  kind: "channel",
  status: "link_broken",
  categoryName: "Fisica",
});

const LINK = makeReport({
  id: "r-link",
  reason: "broken_link",
  newInviteCode: NEW_CODE,
  details: "O link antigo expirou ontem",
  contactWhatsapp: "+5531999998888",
  isContactConsented: true,
  createdAt: "2026-12-01T15:00:00.000Z",
  group: ALPHA,
});
const FULL = makeReport({
  id: "r-full",
  reason: "full",
  details: "O grupo chegou no limite",
  createdAt: "2026-12-03T15:00:00.000Z",
  group: ALPHA,
});
const ABUSE = makeReport({
  id: "r-abuse",
  reason: "abusive",
  details: "Mensagens de spam todo dia",
  createdAt: "2026-12-05T15:00:00.000Z",
  group: BETA,
});
const TAKEDOWN = makeReport({
  id: "r-takedown",
  reason: "admin_takedown",
  isGroupAdmin: true,
  details: "Sou admin e quero sair da lista",
  contactWhatsapp: "+5511912345678",
  isContactConsented: true,
  createdAt: "2026-12-06T15:00:00.000Z",
  group: BETA,
});

let queryClient: QueryClient;

function renderQueue(reports: AdminReport[] = [LINK, FULL, ABUSE, TAKEDOWN]) {
  mocks.fetchPendingReports.mockResolvedValue(reports);
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
  queryClient.setQueryData<PendingCounts>(ADMIN_COUNTS_QUERY_KEY, {
    submissions: 0,
    reports: reports.length,
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DeferredActionProvider>
          <AdminReports onSessionExpired={onSessionExpired} />
        </DeferredActionProvider>
        <Toaster />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function cardOf(details: string): HTMLElement {
  const card = screen.getByText(details).closest("li");
  if (!card) {
    throw new Error(`no card for ${details}`);
  }
  return card;
}

function inCard(details: string) {
  return within(cardOf(details));
}

function sectionNames(): string[] {
  return screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent ?? "");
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
  mocks.resolveReport.mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  onSessionExpired.mockReset();
});

describe("list", () => {
  it("shows the count line and groups the reports, oldest report first", async () => {
    renderQueue();

    expect(await screen.findByText("4 relatos em 2 grupos")).toBeInTheDocument();
    expect(sectionNames()).toEqual(["Calculo 1 Turma A", "Canal de Fisica"]);
    expect(within(cardOf(LINK.details ?? "")).getByText("Contato")).toBeInTheDocument();
  });

  it("shows status, kind, category and the report count in each group header", async () => {
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    const alpha = within(
      screen.getByRole("heading", { level: 2, name: "Calculo 1 Turma A" }).closest("section")!,
    );
    expect(alpha.getByText("Ativo")).toBeInTheDocument();
    expect(alpha.getByText("Grupo")).toBeInTheDocument();
    expect(alpha.getByText("Calculo")).toBeInTheDocument();
    expect(alpha.getByText("2 relatos neste grupo")).toBeInTheDocument();

    const beta = within(
      screen.getByRole("heading", { level: 2, name: "Canal de Fisica" }).closest("section")!,
    );
    expect(beta.getByText("Link quebrado")).toBeInTheDocument();
    expect(beta.getByText("Canal")).toBeInTheDocument();
  });

  it("marks the reason of each report and the admin claim only on a takedown", async () => {
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    expect(inCard(LINK.details ?? "").getByText("O link não funciona")).toBeInTheDocument();
    expect(inCard(TAKEDOWN.details ?? "").getByText("Pedido de remoção")).toBeInTheDocument();
    expect(inCard(TAKEDOWN.details ?? "").getByText("Declarou ser admin")).toBeInTheDocument();
    expect(inCard(ABUSE.details ?? "").getByText("Spam ou abuso")).toBeInTheDocument();
    expect(screen.getAllByText("Declarou ser admin")).toHaveLength(1);
    expect(screen.queryByText("Declarou ser membro")).not.toBeInTheDocument();
  });

  it("offers the current invite link on every report so it can be tested", async () => {
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    for (const report of [LINK, FULL, ABUSE, TAKEDOWN]) {
      const link = inCard(report.details ?? "").getByRole("link", {
        name: `Testar o link de convite ${report.group.inviteCode} (abre em outra aba)`,
      });
      expect(link).toHaveAttribute(
        "href",
        report.group.kind === "channel"
          ? `https://whatsapp.com/channel/${report.group.inviteCode}`
          : `https://chat.whatsapp.com/${report.group.inviteCode}`,
      );
    }
    expect(inCard(FULL.details ?? "").getByText("Código atual")).toBeInTheDocument();
    expect(inCard(FULL.details ?? "").queryByText("Novo código de convite")).toBeNull();
  });

  it("shows the contact block with a chat link, or nothing when no number was left", async () => {
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    const withNumber = inCard(TAKEDOWN.details ?? "");
    expect(withNumber.getByText("Contato")).toBeInTheDocument();
    expect(withNumber.getByRole("link", { name: /Abrir conversa/ })).toHaveAttribute(
      "href",
      "https://wa.me/5511912345678",
    );
    expect(withNumber.getByText("Aceitou ser contatado(a) neste número.")).toBeInTheDocument();
    expect(inCard(ABUSE.details ?? "").queryByText("Contato")).not.toBeInTheDocument();
  });

  it("never writes a phone number to the console", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");
    await user.click(
      inCard(TAKEDOWN.details ?? "").getByRole("button", { name: "Descartar relato" }),
    );

    const logged = spies
      .flatMap((spy) => spy.mock.calls)
      .flat()
      .map(String)
      .join(" ");
    expect(logged).not.toMatch(/\d{8,}/);
  });

  it("changes no group on mount and never calls resolve_report by itself", async () => {
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");
    await advance(DEFERRED_ACTION_DELAY_MS * 4);

    expect(mocks.resolveReport).not.toHaveBeenCalled();
  });
});

describe("actions offered", () => {
  it("offers Apply new link only when the report carries a new code, showing both codes", async () => {
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    const link = inCard(LINK.details ?? "");
    expect(link.getByRole("button", { name: "Aplicar novo link" })).toBeInTheDocument();
    expect(
      link.getByRole("link", {
        name: `Testar o link de convite ${NEW_CODE} (abre em outra aba)`,
      }),
    ).toHaveAttribute("href", `https://chat.whatsapp.com/${NEW_CODE}`);
    expect(
      link.getByRole("link", {
        name: `Testar o link de convite ${OLD_CODE} (abre em outra aba)`,
      }),
    ).toHaveAttribute("href", `https://chat.whatsapp.com/${OLD_CODE}`);
    expect(link.getByText("Novo código de convite")).toBeInTheDocument();
    expect(link.getByText("Código atual")).toBeInTheDocument();
  });

  it("has no Apply new link without a new code", async () => {
    renderQueue([makeReport({ ...LINK, id: "r-nocode", newInviteCode: null })]);
    await screen.findByText("1 relato em 1 grupo");

    expect(screen.queryByRole("button", { name: "Aplicar novo link" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Marcar como link quebrado" })).toBeInTheDocument();
  });

  it("follows the table for a full report and for abuse", async () => {
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    const full = inCard(FULL.details ?? "");
    expect(full.getByRole("button", { name: "Marcar como lotado" })).toBeInTheDocument();
    expect(full.getByRole("button", { name: "Descartar relato" })).toBeInTheDocument();

    const abuse = inCard(ABUSE.details ?? "");
    expect(abuse.getByRole("button", { name: "Remover canal da lista" })).toBeInTheDocument();
    expect(abuse.getByRole("button", { name: "Descartar denúncia" })).toBeInTheDocument();
    expect(abuse.queryByRole("button", { name: "Marcar como lotado" })).not.toBeInTheDocument();
  });

  it("notes an already broken group instead of offering the status", async () => {
    renderQueue([
      makeReport({
        id: "r-b",
        reason: "broken_link",
        details: "Link quebrado de novo",
        group: BETA,
      }),
    ]);
    await screen.findByText("1 relato em 1 grupo");

    expect(screen.getByText("O grupo já está como Link quebrado.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Marcar como link quebrado" }),
    ).not.toBeInTheDocument();
  });

  it("offers only Dismiss for a group already removed", async () => {
    renderQueue([
      makeReport({
        id: "r-gone",
        reason: "broken_link",
        newInviteCode: NEW_CODE,
        details: "Link de grupo removido",
        group: makeReportTarget({ id: "gone", status: "soft_deleted" }),
      }),
    ]);
    await screen.findByText("1 relato em 1 grupo");

    expect(screen.getByRole("button", { name: "Descartar relato" })).toBeInTheDocument();
    expect(screen.getAllByRole("button").map((button) => button.textContent)).not.toContain(
      "Aplicar novo link",
    );
  });
});

describe("deferred actions", () => {
  it("hides the card at once and sends nothing before 8 seconds", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(inCard(LINK.details ?? "").getByRole("button", { name: "Aplicar novo link" }));
    await advance(DEFERRED_ACTION_DELAY_MS - 1000);

    expect(screen.queryByText(LINK.details ?? "")).not.toBeInTheDocument();
    expect(screen.getByText("Novo link aplicado.")).toBeInTheDocument();
    expect(mocks.resolveReport).not.toHaveBeenCalled();
  });

  it("sends apply_new_link once after 8 seconds and drops the cached count", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(inCard(LINK.details ?? "").getByRole("button", { name: "Aplicar novo link" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(mocks.resolveReport).toHaveBeenCalledTimes(1);
    expect(mocks.resolveReport).toHaveBeenCalledWith("r-link", { action: "apply_new_link" });
    expect(queryClient.getQueryData<PendingCounts>(ADMIN_COUNTS_QUERY_KEY)?.reports).toBe(3);
  });

  it.each([
    ["Marcar como lotado", FULL, "full", "Marcado como lotado."],
    ["Marcar como link quebrado", LINK, "link_broken", "Marcado como link quebrado."],
  ] as const)("%s sends update_status %s", async (label, report, status, message) => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    const card = inCard(report.details ?? "");
    await user.click(card.getByRole("button", { name: label }));
    expect(screen.getByText(message)).toBeInTheDocument();
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(mocks.resolveReport).toHaveBeenCalledWith(report.id, {
      action: "update_status",
      newStatus: status,
    });
  });

  it("sends update_status active for a not full report", async () => {
    const user = setupUser();
    renderQueue([
      makeReport({
        id: "r-nf",
        reason: "not_full",
        details: "Já tem vaga de novo",
        group: makeReportTarget({ id: "nf", status: "full" }),
      }),
    ]);
    await screen.findByText("1 relato em 1 grupo");

    await user.click(screen.getByRole("button", { name: "Marcar como ativo" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(mocks.resolveReport).toHaveBeenCalledWith("r-nf", {
      action: "update_status",
      newStatus: "active",
    });
  });

  it("restores the card on Undo and never sends", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(
      inCard(FULL.details ?? "").getByRole("button", { name: "Marcar como lotado" }),
    );
    expect(screen.queryByText(FULL.details ?? "")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await advance(DEFERRED_ACTION_DELAY_MS * 2);

    expect(screen.getByText(FULL.details ?? "")).toBeInTheDocument();
    expect(mocks.resolveReport).not.toHaveBeenCalled();
  });

  it("shows a neutral hint on the sibling reports of an acted-on group, without acting", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");
    expect(screen.queryByText(/Este grupo já foi tratado/)).not.toBeInTheDocument();

    await user.click(inCard(LINK.details ?? "").getByRole("button", { name: "Aplicar novo link" }));
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(inCard(FULL.details ?? "").getByText(/Este grupo já foi tratado/)).toBeInTheDocument();
    expect(inCard(ABUSE.details ?? "").queryByText(/Este grupo já foi tratado/)).toBeNull();
    expect(mocks.resolveReport).toHaveBeenCalledTimes(1);
  });

  it("updates the cached group status so siblings offer the right actions afterwards", async () => {
    const user = setupUser();
    const brokenGroup = makeReportTarget({
      id: "broken",
      name: "Grupo Quebrado",
      status: "link_broken",
    });
    renderQueue([
      makeReport({
        id: "r-new-link",
        reason: "broken_link",
        newInviteCode: NEW_CODE,
        details: "Segue o link novo do grupo",
        createdAt: "2026-12-01T15:00:00.000Z",
        group: brokenGroup,
      }),
      makeReport({
        id: "r-open",
        reason: "not_full",
        details: "Voltou a ter vagas agora",
        createdAt: "2026-12-02T15:00:00.000Z",
        group: brokenGroup,
      }),
    ]);
    await screen.findByText("2 relatos em 1 grupo");
    expect(
      inCard("Voltou a ter vagas agora").getByRole("button", { name: "Marcar como ativo" }),
    ).toBeInTheDocument();

    await user.click(
      inCard("Segue o link novo do grupo").getByRole("button", { name: "Aplicar novo link" }),
    );
    await advance(DEFERRED_ACTION_DELAY_MS);

    const sibling = inCard("Voltou a ter vagas agora");
    expect(sibling.getByText("O grupo já está como Ativo.")).toBeInTheDocument();
    expect(sibling.queryByRole("button", { name: "Marcar como ativo" })).not.toBeInTheDocument();
  });
});

describe("confirmed actions", () => {
  it("asks before removing a group and sends nothing until confirmed", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(
      inCard(ABUSE.details ?? "").getByRole("button", { name: "Remover canal da lista" }),
    );

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Remover este grupo da lista pública?")).toBeInTheDocument();
    expect(mocks.resolveReport).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await advance(DEFERRED_ACTION_DELAY_MS);
    expect(mocks.resolveReport).not.toHaveBeenCalled();
    expect(screen.getByText(ABUSE.details ?? "")).toBeInTheDocument();
  });

  it("removes the group with soft_deleted after confirming, then drops the card", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(
      inCard(ABUSE.details ?? "").getByRole("button", { name: "Remover canal da lista" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remover" }),
    );

    await waitFor(() =>
      expect(mocks.resolveReport).toHaveBeenCalledWith("r-abuse", {
        action: "update_status",
        newStatus: "soft_deleted",
      }),
    );
    await waitFor(() => expect(screen.queryByText(ABUSE.details ?? "")).not.toBeInTheDocument());
    expect(screen.getByText("Grupo removido da lista.")).toBeInTheDocument();
  });

  it("warns that the number is deleted and dismisses only after confirming", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(inCard(FULL.details ?? "").getByRole("button", { name: "Descartar relato" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Descartar este relato?")).toBeInTheDocument();
    expect(
      within(dialog).getByText("O relato e o número de WhatsApp dele serão apagados para sempre."),
    ).toBeInTheDocument();
    expect(mocks.resolveReport).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Descartar" }));

    await waitFor(() =>
      expect(mocks.resolveReport).toHaveBeenCalledWith("r-full", { action: "dismiss" }),
    );
    await waitFor(() => expect(screen.queryByText(FULL.details ?? "")).not.toBeInTheDocument());
  });

  it("uses the abuse wording when dismissing a denúncia", async () => {
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(
      inCard(ABUSE.details ?? "").getByRole("button", { name: "Descartar denúncia" }),
    );

    expect(await screen.findByText("Descartar esta denúncia?")).toBeInTheDocument();
  });
});

describe("failures", () => {
  it("returns the card with the removed-group message and leaves only Dismiss", async () => {
    mocks.resolveReport.mockRejectedValue(new AdminActionError("GROUP_NOT_AVAILABLE"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(
      inCard(FULL.details ?? "").getByRole("button", { name: "Marcar como lotado" }),
    );
    await advance(DEFERRED_ACTION_DELAY_MS);

    const card = inCard(FULL.details ?? "");
    expect(card.getByRole("alert")).toHaveTextContent(
      "Este grupo já foi removido da lista. Descarte o relato.",
    );
    expect(card.queryByRole("button", { name: "Marcar como lotado" })).not.toBeInTheDocument();
    expect(card.getByRole("button", { name: "Descartar relato" })).toBeInTheDocument();
  });

  it("falls back to the generic message and keeps the report in place", async () => {
    mocks.resolveReport.mockRejectedValue(new Error("boom"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(
      inCard(FULL.details ?? "").getByRole("button", { name: "Marcar como lotado" }),
    );
    await advance(DEFERRED_ACTION_DELAY_MS);

    const card = inCard(FULL.details ?? "");
    expect(card.getByRole("alert")).toHaveTextContent(
      "Não foi possível concluir. O relato continua na fila. Tente de novo.",
    );
    expect(card.getByRole("button", { name: "Marcar como lotado" })).toBeEnabled();
    expect(queryClient.getQueryData<PendingCounts>(ADMIN_COUNTS_QUERY_KEY)?.reports).toBe(4);
  });

  it("keeps a confirmed dismissal in place with a message when it fails", async () => {
    mocks.resolveReport.mockRejectedValue(new AdminActionError("INTERNAL_ERROR"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(inCard(FULL.details ?? "").getByRole("button", { name: "Descartar relato" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Descartar" }),
    );

    await waitFor(() =>
      expect(inCard(FULL.details ?? "").getByRole("alert")).toHaveTextContent(
        "Não foi possível concluir.",
      ),
    );
  });

  it("replaces a report handled elsewhere with a notice that OK clears", async () => {
    mocks.resolveReport.mockRejectedValue(new AdminActionError("NOT_FOUND"));
    const user = setupUser();
    renderQueue();
    await screen.findByText("4 relatos em 2 grupos");

    await user.click(
      inCard(FULL.details ?? "").getByRole("button", { name: "Marcar como lotado" }),
    );
    await advance(DEFERRED_ACTION_DELAY_MS);

    expect(
      screen.getByText("Este relato já foi tratado por outra pessoa. A fila foi atualizada."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "OK" }));

    expect(screen.queryByText(/já foi tratado por outra pessoa/)).not.toBeInTheDocument();
    expect(screen.queryByText(FULL.details ?? "")).not.toBeInTheDocument();
  });
});

describe("states", () => {
  it("shows a busy skeleton while loading", () => {
    mocks.fetchPendingReports.mockReturnValue(new Promise(() => undefined));
    queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DeferredActionProvider>
            <AdminReports onSessionExpired={onSessionExpired} />
          </DeferredActionProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(document.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("shows the empty state", async () => {
    renderQueue([]);

    expect(await screen.findByText("Nenhum problema pendente.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Links quebrados, grupos lotados, abusos e pedidos de remoção aparecem aqui.",
      ),
    ).toBeInTheDocument();
  });

  it("shows an error with a retry that refetches", async () => {
    const user = setupUser();
    mocks.fetchPendingReports.mockRejectedValueOnce(new AdminActionError("NETWORK"));
    mocks.fetchPendingReports.mockResolvedValue([LINK]);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DeferredActionProvider>
            <AdminReports onSessionExpired={onSessionExpired} />
          </DeferredActionProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Não foi possível carregar a fila")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText(LINK.details ?? "")).toBeInTheDocument();
  });
});
