import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminGroups } from "@/components/features/AdminGroups/AdminGroups";
import { Toaster } from "@/components/ui/sonner";
import {
  CHANNEL_CODE,
  chooseCategory,
  createCategory,
  GROUP_CODE,
  pasteInto,
  stubWideViewport,
  type User,
} from "@/test/suggestHarness";
import { AdminActionError } from "@/services/adminGroups";
import { makeAdminGroup, makeCategory, makeGroupRow } from "@/utils/testFactories";
import "@/i18n";

const mocks = vi.hoisted(() => ({
  fetchAdminGroups: vi.fn(),
  fetchAdminCategories: vi.fn(),
  createGroup: vi.fn(),
  updateGroup: vi.fn(),
  fetchExportSnapshot: vi.fn(),
  downloadJson: vi.fn(),
}));

vi.mock("@/services/adminGroups", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminGroups")>()),
  fetchAdminGroups: mocks.fetchAdminGroups,
  fetchAdminCategories: mocks.fetchAdminCategories,
  createGroup: mocks.createGroup,
  updateGroup: mocks.updateGroup,
  fetchExportSnapshot: mocks.fetchExportSnapshot,
}));
vi.mock("@/utils/downloadJson", () => ({ downloadJson: mocks.downloadJson }));

const education = makeCategory({ id: "edu", name: "Educação", sort_order: 1 });
const sports = makeCategory({ id: "esp", name: "Esportes", sort_order: 2 });

const GROUPS = [
  makeAdminGroup({
    id: "g1",
    name: "Calculo Um",
    description: "Duvidas de calculo da turma",
    status: "active",
    category_id: "edu",
    categories: education,
    invite_code: GROUP_CODE,
  }),
  makeAdminGroup({
    id: "g2",
    name: "Fisica Basica",
    status: "full",
    is_official: true,
    category_id: "edu",
    categories: education,
    invite_code: "b".repeat(22),
  }),
  makeAdminGroup({
    id: "g3",
    name: "Canal da Reitoria",
    kind: "channel",
    status: "link_broken",
    category_id: "esp",
    categories: sports,
    invite_code: CHANNEL_CODE,
  }),
  makeAdminGroup({
    id: "g4",
    name: "Grupo Removido",
    status: "soft_deleted",
    category_id: "esp",
    categories: sports,
    invite_code: "d".repeat(22),
  }),
];

const onSessionExpired = vi.fn();

function renderGroups() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={client}>
      <AdminGroups onSessionExpired={onSessionExpired} />
      <Toaster />
    </QueryClientProvider>,
  );
}

async function openCard(user: User, name: string) {
  await user.click(await screen.findByRole("button", { name: new RegExp(name) }));
  return screen.findByRole("dialog");
}

async function chooseStatus(user: User, dialog: HTMLElement, option: string) {
  await user.click(within(dialog).getByRole("combobox", { name: "Status" }));
  await user.click(await screen.findByRole("option", { name: option }));
}

beforeEach(() => {
  stubWideViewport();
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => undefined;
  Element.prototype.releasePointerCapture = () => undefined;
  mocks.fetchAdminGroups.mockResolvedValue(GROUPS);
  mocks.fetchAdminCategories.mockResolvedValue([
    { id: "edu", name: "Educação" },
    { id: "esp", name: "Esportes" },
  ]);
  mocks.createGroup.mockResolvedValue("new-id");
  mocks.updateGroup.mockResolvedValue(undefined);
});

afterEach(() => {
  toast.dismiss();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  onSessionExpired.mockReset();
});

describe("list", () => {
  it("shows every group, soft deleted included, with its status and the count", async () => {
    renderGroups();

    expect(await screen.findByRole("button", { name: /Grupo Removido/ })).toHaveTextContent(
      "Removido",
    );
    expect(screen.getByRole("button", { name: /Fisica Basica/ })).toHaveTextContent("Lotado");
    expect(screen.getByRole("button", { name: /Fisica Basica/ })).toHaveTextContent("Nosso");
    expect(screen.getByRole("button", { name: /Canal da Reitoria/ })).toHaveTextContent("Canal");
    expect(screen.getByText("4 grupos e canais")).toBeInTheDocument();
  });

  it("narrows by status, kind, ownership and search", async () => {
    const user = userEvent.setup();
    renderGroups();
    await screen.findByRole("button", { name: /Calculo Um/ });

    await user.click(screen.getByRole("button", { name: "Removidos" }));
    expect(screen.getAllByRole("button", { name: /Grupo Removido/ })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /Calculo Um/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Todos" }));
    await user.click(screen.getByRole("button", { name: "Nossos" }));
    expect(screen.getByText("1 grupos e canais")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Nossos" }));

    await user.click(screen.getByRole("button", { name: "Canais" }));
    expect(screen.getByRole("button", { name: /Canal da Reitoria/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Calculo Um/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lotados" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Canais" }));

    await user.type(screen.getByRole("searchbox", { name: "Buscar grupos e canais" }), "fisica");
    expect(screen.getByText("1 grupos e canais")).toBeInTheDocument();
  });

  it("offers to clear the filters when nothing matches", async () => {
    const user = userEvent.setup();
    renderGroups();
    await screen.findByRole("button", { name: /Calculo Um/ });

    await user.type(screen.getByRole("searchbox"), "zzzzzz");
    expect(await screen.findByText("Nenhum grupo encontrado")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));

    expect(await screen.findByRole("button", { name: /Calculo Um/ })).toBeInTheDocument();
  });

  it("shows a retryable error when the list cannot load", async () => {
    const user = userEvent.setup();
    mocks.fetchAdminGroups.mockRejectedValueOnce(new AdminActionError("NETWORK"));
    renderGroups();

    expect(await screen.findByText("Não foi possível carregar os grupos")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByRole("button", { name: /Calculo Um/ })).toBeInTheDocument();
  });
});

describe("create", () => {
  it("sends only the editable fields and the extracted code", async () => {
    const user = userEvent.setup();
    renderGroups();
    await user.click(await screen.findByRole("button", { name: "Novo grupo ou canal" }));
    const dialog = await screen.findByRole("dialog", { name: "Novo grupo ou canal" });

    await pasteInto(user, within(dialog).getByLabelText(/^Nome/), "Monitoria de Calculo");
    await chooseCategory(user, dialog, "Educação");
    await pasteInto(
      user,
      within(dialog).getByLabelText("Link ou código de convite"),
      `https://chat.whatsapp.com/${GROUP_CODE}?mode=r`,
    );
    await user.click(within(dialog).getByRole("button", { name: "Criar" }));

    await waitFor(() => expect(mocks.createGroup).toHaveBeenCalledTimes(1));
    expect(mocks.createGroup).toHaveBeenCalledWith({
      kind: "group",
      name: "Monitoria de Calculo",
      description: null,
      inviteCode: GROUP_CODE,
      isOfficial: false,
      status: "active",
      category: { kind: "existing", categoryId: "edu" },
    });
    expect(await screen.findByText("Grupo salvo.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("offers no status choice when creating", async () => {
    const user = userEvent.setup();
    renderGroups();
    await user.click(await screen.findByRole("button", { name: "Novo grupo ou canal" }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).queryByRole("combobox", { name: "Status" })).not.toBeInTheDocument();
  });

  it("sends a new category by name and switches to channel on a channel link", async () => {
    const user = userEvent.setup();
    renderGroups();
    await user.click(await screen.findByRole("button", { name: "Novo grupo ou canal" }));
    const dialog = await screen.findByRole("dialog");

    await pasteInto(user, within(dialog).getByLabelText(/^Nome/), "Avisos da Reitoria");
    await createCategory(user, dialog, "Institucional");
    await pasteInto(
      user,
      within(dialog).getByLabelText("Link ou código de convite"),
      `https://whatsapp.com/channel/${CHANNEL_CODE}`,
    );
    await user.click(within(dialog).getByRole("switch", { name: /Nosso/ }));
    await user.click(within(dialog).getByRole("button", { name: "Criar" }));

    await waitFor(() => expect(mocks.createGroup).toHaveBeenCalledTimes(1));
    expect(mocks.createGroup).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "channel",
        inviteCode: CHANNEL_CODE,
        isOfficial: true,
        category: { kind: "new", name: "Institucional" },
      }),
    );
  });

  it("blocks an empty form without calling the server", async () => {
    const user = userEvent.setup();
    renderGroups();
    await user.click(await screen.findByRole("button", { name: "Novo grupo ou canal" }));
    const dialog = await screen.findByRole("dialog");

    await user.click(within(dialog).getByRole("button", { name: "Criar" }));

    expect(await within(dialog).findByText("Use de 3 a 100 caracteres.")).toBeInTheDocument();
    expect(mocks.createGroup).not.toHaveBeenCalled();
  });
});

describe("edit", () => {
  it("prefills the group, locks the kind and saves at once with a toast", async () => {
    const user = userEvent.setup();
    renderGroups();
    const dialog = await openCard(user, "Calculo Um");

    expect(within(dialog).getByText("Editar grupo")).toBeInTheDocument();
    expect(within(dialog).getByText("O tipo não pode ser alterado.")).toBeInTheDocument();
    expect(within(dialog).queryByRole("radio")).not.toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Nome/)).toHaveValue("Calculo Um");
    expect(within(dialog).getByLabelText("Link ou código de convite")).toHaveValue(GROUP_CODE);

    await user.clear(within(dialog).getByLabelText(/^Nome/));
    await user.type(within(dialog).getByLabelText(/^Nome/), "Calculo Dois");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(mocks.updateGroup).toHaveBeenCalledTimes(1));
    expect(mocks.updateGroup).toHaveBeenCalledWith(
      "g1",
      expect.objectContaining({
        name: "Calculo Dois",
        description: "Duvidas de calculo da turma",
        inviteCode: GROUP_CODE,
        category: { kind: "existing", categoryId: "edu" },
      }),
    );
    expect(await screen.findByText("Grupo salvo.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("keeps the typed data and names the problem when the invite is already used", async () => {
    const user = userEvent.setup();
    mocks.updateGroup.mockRejectedValue(new AdminActionError("INVITE_CODE_IN_USE"));
    renderGroups();
    const dialog = await openCard(user, "Calculo Um");

    await user.clear(within(dialog).getByLabelText(/^Nome/));
    await user.type(within(dialog).getByLabelText(/^Nome/), "Outro Nome");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Este convite já está em uso por outro grupo da lista.",
    );
    expect(within(dialog).getByLabelText(/^Nome/)).toHaveValue("Outro Nome");
    expect(within(dialog).getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it.each([
    ["NETWORK", "Sem conexão. Verifique a internet e tente de novo."],
    ["INVALID_PAYLOAD", "Alguns dados não são válidos. Confira os campos e tente de novo."],
  ] as const)("maps %s to its own message", async (code, message) => {
    const user = userEvent.setup();
    mocks.updateGroup.mockRejectedValue(new AdminActionError(code));
    renderGroups();
    const dialog = await openCard(user, "Calculo Um");

    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
  });

  it("closes the status list on a second click instead of reopening it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderGroups();
    const dialog = await openCard(user, "Calculo Um");
    const trigger = within(dialog).getByRole("combobox", { name: "Status" });

    await user.click(trigger);
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await user.click(trigger);

    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
  });

  it("does not offer Lotado for a channel", async () => {
    const user = userEvent.setup();
    renderGroups();
    const dialog = await openCard(user, "Canal da Reitoria");

    await user.click(within(dialog).getByRole("combobox", { name: "Status" }));

    expect(await screen.findByRole("option", { name: "Ativo" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Lotado" })).not.toBeInTheDocument();
    expect(within(dialog).getByText("Canais não têm a opção Lotado.")).toBeInTheDocument();
  });
});

describe("soft delete", () => {
  it("asks before removing and changes nothing when cancelled", async () => {
    const user = userEvent.setup();
    renderGroups();
    const dialog = await openCard(user, "Calculo Um");

    await chooseStatus(user, dialog, "Removido");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    const confirm = await screen.findByRole("alertdialog");
    expect(confirm).toHaveTextContent("Remover este grupo da lista pública?");
    await user.click(within(confirm).getByRole("button", { name: "Cancelar" }));

    expect(mocks.updateGroup).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Editar grupo" })).toBeInTheDocument();
  });

  it("removes after the confirmation", async () => {
    const user = userEvent.setup();
    renderGroups();
    const dialog = await openCard(user, "Calculo Um");

    await chooseStatus(user, dialog, "Removido");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remover" }),
    );

    await waitFor(() => expect(mocks.updateGroup).toHaveBeenCalledTimes(1));
    expect(mocks.updateGroup).toHaveBeenCalledWith(
      "g1",
      expect.objectContaining({ status: "soft_deleted" }),
    );
  });

  it("restores a removed group without asking", async () => {
    const user = userEvent.setup();
    renderGroups();
    const dialog = await openCard(user, "Grupo Removido");

    await chooseStatus(user, dialog, "Ativo");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(mocks.updateGroup).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(mocks.updateGroup).toHaveBeenCalledWith(
      "g4",
      expect.objectContaining({ status: "active" }),
    );
  });

  it("has no way to delete a group for good", async () => {
    const user = userEvent.setup();
    renderGroups();
    const dialog = await openCard(user, "Calculo Um");

    expect(screen.queryByRole("button", { name: /excluir|apagar|deletar/i })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: /excluir|apagar|deletar/i })).toBeNull();
  });
});

describe("export", () => {
  const snapshot = {
    categories: [
      { id: "edu", name: "Educação", slug: "educacao", sort_order: 1, created_at: "2026-01-01" },
    ],
    groups: [makeGroupRow({ id: "g1" }), makeGroupRow({ id: "g4", status: "soft_deleted" })],
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 10, 0));
  });

  it("downloads a dated file with every category and group and confirms it", async () => {
    mocks.fetchExportSnapshot.mockResolvedValue(snapshot);
    const user = userEvent.setup();
    renderGroups();

    await user.click(await screen.findByRole("button", { name: "Exportar grupos" }));

    await waitFor(() => expect(mocks.downloadJson).toHaveBeenCalledTimes(1));
    expect(mocks.downloadJson).toHaveBeenCalledWith("ufmgrupos-export-2026-12-18.json", {
      exported_at: new Date(2026, 11, 18, 10, 0).toISOString(),
      categories: snapshot.categories,
      groups: snapshot.groups,
    });
    expect(
      await screen.findByText("Arquivo ufmgrupos-export-2026-12-18.json baixado."),
    ).toBeInTheDocument();
  });

  it("shows progress while exporting and disables the button", async () => {
    mocks.fetchExportSnapshot.mockReturnValue(new Promise(() => undefined));
    const user = userEvent.setup();
    renderGroups();

    await user.click(await screen.findByRole("button", { name: "Exportar grupos" }));

    const button = await screen.findByRole("button", { name: "Exportando…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("explains a failure and offers another try", async () => {
    mocks.fetchExportSnapshot.mockRejectedValueOnce(new AdminActionError("NETWORK"));
    mocks.fetchExportSnapshot.mockResolvedValueOnce(snapshot);
    const user = userEvent.setup();
    renderGroups();

    await user.click(await screen.findByRole("button", { name: "Exportar grupos" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível exportar. Tente de novo.",
    );
    expect(mocks.downloadJson).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(mocks.downloadJson).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });
});
