import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useImperativeHandle, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ReportDialog } from "@/components/features/ReportDialog/ReportDialog";
import { ReportProvider } from "@/components/features/ReportProvider/ReportProvider";
import { useReport } from "@/hooks/report";
import type { SubmitResult } from "@/services/edgeFunction";
import type { Group } from "@/types/domain";
import { makeCategory, makeGroup } from "@/utils/testFactories";
import "@/i18n";

const mocks = vi.hoisted(() => ({
  submitReport: vi.fn(),
  getToken: vi.fn(),
  fetchGroups: vi.fn(),
}));

vi.mock("@/services/report", () => ({ submitReport: mocks.submitReport }));

vi.mock("@/services/groups", () => ({
  GROUPS_QUERY_KEY: ["groups"],
  fetchGroups: mocks.fetchGroups,
}));

vi.mock("@/components/features/Turnstile/Turnstile", () => ({
  Turnstile: ({ ref }: { ref: Ref<{ getToken: () => Promise<string> }> }) => {
    useImperativeHandle(ref, () => ({ getToken: mocks.getToken }));
    return null;
  },
}));

const education = makeCategory({ id: "edu", name: "Educação", sort_order: 1 });
const GROUP_CODE = "AbCdEfGhIjKlMnOpQrStUv";
const CHANNEL_CODE = "0029VaAbCdEfGhIjKlMnOp_-";
const PHONE_DIGITS = "31999999999";
const PHONE_E164 = `+55${PHONE_DIGITS}`;

const activeGroup = makeGroup({ id: "calc", name: "Cálculo", categories: education });
const fullGroup = makeGroup({ id: "volley", name: "Vôlei", status: "full" });
const brokenGroup = makeGroup({ id: "chess", name: "Xadrez", status: "link_broken" });
const channel = makeGroup({ id: "news", name: "Avisos", kind: "channel" });
const groups = [activeGroup, fullGroup, brokenGroup, channel];

type User = ReturnType<typeof userEvent.setup>;

function Openers() {
  const { openReport, openReportPicker } = useReport();

  return (
    <>
      <button type='button' onClick={() => openReport(activeGroup)}>
        open-active
      </button>
      <button type='button' onClick={() => openReport(fullGroup)}>
        open-full
      </button>
      <button type='button' onClick={() => openReport(brokenGroup)}>
        open-broken
      </button>
      <button type='button' onClick={() => openReport(channel)}>
        open-channel
      </button>
      <button type='button' onClick={() => openReport(fullGroup, { reason: "not_full" })}>
        open-not-full
      </button>
      <button
        type='button'
        onClick={() => openReport(brokenGroup, { reason: "broken_link", linkChoice: "have" })}
      >
        open-new-link
      </button>
      <button type='button' onClick={openReportPicker}>
        open-picker
      </button>
    </>
  );
}

function renderReport() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={client}>
      <ReportProvider>
        <Openers />
        <ReportDialog />
      </ReportProvider>
    </QueryClientProvider>,
  );
}

async function open(user: User, label: string): Promise<HTMLElement> {
  await user.click(screen.getByRole("button", { name: label }));
  return screen.findByRole("dialog");
}

const reasonRadio = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole("radio", { name });

const queryReason = (dialog: HTMLElement, name: string) =>
  within(dialog).queryByRole("radio", { name });

async function pick(user: User, dialog: HTMLElement, name: string) {
  await user.click(reasonRadio(dialog, name));
}

async function paste(user: User, element: HTMLElement, text: string) {
  await user.click(element);
  await user.paste(text);
}

const submitButton = (dialog: HTMLElement, name: string | RegExp) =>
  within(dialog).getByRole("button", { name });

function stubWideViewport() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

beforeEach(() => {
  stubWideViewport();
  mocks.fetchGroups.mockResolvedValue(groups);
  mocks.getToken.mockResolvedValue("token-1");
  mocks.submitReport.mockResolvedValue({ ok: true } satisfies SubmitResult);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});

describe("reasons offered", () => {
  it("offers the full reason, not the no longer full one, for an active group", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");

    expect(reasonRadio(dialog, "O link não funciona")).toBeInTheDocument();
    expect(reasonRadio(dialog, "O grupo está lotado")).toBeInTheDocument();
    expect(reasonRadio(dialog, "Spam ou conteúdo abusivo")).toBeInTheDocument();
    expect(reasonRadio(dialog, "Quero remover meu grupo")).toBeInTheDocument();
    expect(queryReason(dialog, "O grupo não está mais lotado")).not.toBeInTheDocument();
  });

  it("offers the no longer full reason, not the full one, for a full group", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-full");

    expect(reasonRadio(dialog, "O grupo não está mais lotado")).toBeInTheDocument();
    expect(queryReason(dialog, "O grupo está lotado")).not.toBeInTheDocument();
  });

  it("offers neither full reason for a link broken group but keeps Broken Link", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-broken");

    expect(reasonRadio(dialog, "O link não funciona")).toBeInTheDocument();
    expect(queryReason(dialog, "O grupo está lotado")).not.toBeInTheDocument();
    expect(queryReason(dialog, "O grupo não está mais lotado")).not.toBeInTheDocument();
  });

  it("never offers a full reason for a channel and words the takedown for a channel", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-channel");

    expect(queryReason(dialog, "O grupo está lotado")).not.toBeInTheDocument();
    expect(queryReason(dialog, "O grupo não está mais lotado")).not.toBeInTheDocument();
    expect(reasonRadio(dialog, "O link não funciona")).toBeInTheDocument();
  });

  it("pins the target group name and status", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-full");

    expect(within(dialog).getByText("Vôlei")).toBeInTheDocument();
    expect(within(dialog).getByText("Lotado")).toBeInTheDocument();
  });
});

describe("pre-selection", () => {
  it("starts on the no longer full reason, still changeable", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-not-full");

    expect(reasonRadio(dialog, "O grupo não está mais lotado")).toBeChecked();

    await pick(user, dialog, "Spam ou conteúdo abusivo");

    expect(reasonRadio(dialog, "Spam ou conteúdo abusivo")).toBeChecked();
  });

  it("starts on Broken Link with the new link input revealed", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-new-link");

    expect(reasonRadio(dialog, "O link não funciona")).toBeChecked();
    expect(within(dialog).getByRole("radio", { name: "Tenho" })).toBeChecked();
    expect(
      within(dialog).getByRole("textbox", { name: "Novo link ou código do convite" }),
    ).toBeInTheDocument();
  });

  it("starts with no reason selected when opened from the plain report button", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");

    for (const radio of within(dialog).getAllByRole("radio")) {
      expect(radio).not.toBeChecked();
    }
  });
});

describe("fields per reason", () => {
  it("shows no extra field for the full reason", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "O grupo está lotado");

    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("shows details and an optional phone for abuse, and no admin checkbox", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Spam ou conteúdo abusivo");

    expect(
      within(dialog).getByRole("textbox", { name: /Detalhes \(opcional\)/ }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("textbox", { name: "Seu WhatsApp (opcional)" }),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("shows the admin checkbox, a required phone and the reason for a takedown", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Quero remover meu grupo");

    expect(
      within(dialog).getByRole("checkbox", { name: "Sou administrador deste grupo ou canal." }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("textbox", {
        name: "Seu WhatsApp (para confirmar que você é admin)",
      }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("textbox", { name: /Motivo da remoção/ })).toBeInTheDocument();
  });

  it("hides the new link field when the user does not have it", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "O link não funciona");

    expect(
      within(dialog).getByRole("textbox", { name: "Novo link ou código do convite" }),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("radio", { name: "Não tenho" }));

    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("clears hidden fields when the reason changes so stale values never submit", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Spam ou conteúdo abusivo");
    await paste(
      user,
      within(dialog).getByRole("textbox", { name: /Detalhes/ }),
      "Mensagens de spam",
    );
    await pick(user, dialog, "O grupo está lotado");
    await user.click(submitButton(dialog, "Avisar que está lotado"));

    await waitFor(() => expect(mocks.submitReport).toHaveBeenCalledTimes(1));
    expect(mocks.submitReport).toHaveBeenCalledWith({ reason: "full", groupId: "calc" }, "token-1");
  });

  it("empties the details when coming back to a reason that has them", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Spam ou conteúdo abusivo");
    await paste(
      user,
      within(dialog).getByRole("textbox", { name: /Detalhes/ }),
      "Mensagens de spam",
    );
    await pick(user, dialog, "Quero remover meu grupo");
    await pick(user, dialog, "Spam ou conteúdo abusivo");

    expect(within(dialog).getByRole("textbox", { name: /Detalhes/ })).toHaveValue("");
  });
});

describe("submitting", () => {
  it("submits full and shows the thank-you state", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "O grupo está lotado");
    await user.click(submitButton(dialog, "Avisar que está lotado"));

    expect(await within(dialog).findByText("Recebemos o seu pedido")).toBeInTheDocument();
    expect(within(dialog).queryByRole("radio")).not.toBeInTheDocument();
  });

  it("submits not_full from the pre-selected variant", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-not-full");
    await user.click(submitButton(dialog, "Avisar que não está lotado"));

    await waitFor(() =>
      expect(mocks.submitReport).toHaveBeenCalledWith(
        { reason: "not_full", groupId: "volley" },
        "token-1",
      ),
    );
  });

  it("submits a broken link flag immediately when the user has no new link", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "O link não funciona");
    await user.click(within(dialog).getByRole("radio", { name: "Não tenho" }));
    await user.click(submitButton(dialog, "Avisar do link quebrado"));

    await waitFor(() =>
      expect(mocks.submitReport).toHaveBeenCalledWith(
        { reason: "broken_link", groupId: "calc", newInviteCode: null, contact: null },
        "token-1",
      ),
    );
  });

  it("requires a valid new link in the target's kind", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-new-link");
    const field = within(dialog).getByRole("textbox", { name: "Novo link ou código do convite" });

    await user.click(submitButton(dialog, "Enviar link novo"));

    expect(
      await within(dialog).findByText("Cole o link ou o código do convite."),
    ).toBeInTheDocument();
    expect(mocks.submitReport).not.toHaveBeenCalled();

    await paste(user, field, `https://whatsapp.com/channel/${CHANNEL_CODE}`);
    await user.click(submitButton(dialog, "Enviar link novo"));

    expect(await within(dialog).findByText(/Esse link é de outro tipo/)).toBeInTheDocument();
    expect(mocks.submitReport).not.toHaveBeenCalled();
  });

  it("sends only the code of a new group link", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-new-link");
    await paste(
      user,
      within(dialog).getByRole("textbox", { name: "Novo link ou código do convite" }),
      `https://chat.whatsapp.com/${GROUP_CODE}`,
    );
    await user.click(submitButton(dialog, "Enviar link novo"));

    await waitFor(() =>
      expect(mocks.submitReport).toHaveBeenCalledWith(
        { reason: "broken_link", groupId: "chess", newInviteCode: GROUP_CODE, contact: null },
        "token-1",
      ),
    );
  });

  it("submits abuse with no details and no phone", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Spam ou conteúdo abusivo");
    await user.click(submitButton(dialog, "Enviar denúncia"));

    await waitFor(() =>
      expect(mocks.submitReport).toHaveBeenCalledWith(
        { reason: "abusive", groupId: "calc", details: null, contact: null },
        "token-1",
      ),
    );
  });

  it("requires consent once a phone is typed for abuse", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Spam ou conteúdo abusivo");
    await paste(
      user,
      within(dialog).getByRole("textbox", { name: "Seu WhatsApp (opcional)" }),
      PHONE_DIGITS,
    );
    await user.click(submitButton(dialog, "Enviar denúncia"));

    expect(await within(dialog).findByText(/Marque o consentimento/)).toBeInTheDocument();
    expect(mocks.submitReport).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("checkbox", { name: /Concordo em ser contatado/ }));
    await user.click(submitButton(dialog, "Enviar denúncia"));

    await waitFor(() =>
      expect(mocks.submitReport).toHaveBeenCalledWith(
        { reason: "abusive", groupId: "calc", details: null, contact: PHONE_E164 },
        "token-1",
      ),
    );
  });

  it("blocks an empty takedown and lists what is missing", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Quero remover meu grupo");
    await user.click(submitButton(dialog, "Pedir remoção"));

    expect(await within(dialog).findByText(/Marque a confirmação/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Digite um número de WhatsApp completo/)).toBeInTheDocument();
    expect(within(dialog).getByText("Use de 10 a 300 caracteres.")).toBeInTheDocument();
    expect(mocks.submitReport).not.toHaveBeenCalled();
  });

  it("submits a complete takedown with the admin claim data", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Quero remover meu grupo");
    await user.click(
      within(dialog).getByRole("checkbox", { name: "Sou administrador deste grupo ou canal." }),
    );
    await paste(
      user,
      within(dialog).getByRole("textbox", { name: /para confirmar que você é admin/ }),
      PHONE_DIGITS,
    );
    await user.click(within(dialog).getByRole("checkbox", { name: /Concordo em ser contatado/ }));
    await paste(
      user,
      within(dialog).getByRole("textbox", { name: /Motivo da remoção/ }),
      "Não uso mais este grupo",
    );
    await user.click(submitButton(dialog, "Pedir remoção"));

    await waitFor(() =>
      expect(mocks.submitReport).toHaveBeenCalledWith(
        {
          reason: "admin_takedown",
          groupId: "calc",
          details: "Não uso mais este grupo",
          contact: PHONE_E164,
        },
        "token-1",
      ),
    );
  });

  it("disables submit while in flight and shows the sending label", async () => {
    const user = userEvent.setup();
    let release: (result: SubmitResult) => void = () => undefined;
    mocks.submitReport.mockReturnValue(
      new Promise<SubmitResult>((resolve) => {
        release = resolve;
      }),
    );
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "O grupo está lotado");
    await user.click(submitButton(dialog, "Avisar que está lotado"));

    const pending = await within(dialog).findByRole("button", { name: "Enviando…" });
    expect(pending).toBeDisabled();

    release({ ok: true });

    expect(await within(dialog).findByText("Recebemos o seu pedido")).toBeInTheDocument();
  });
});

describe("failures", () => {
  it.each([
    ["RATE_LIMITED", /Muitas tentativas seguidas/],
    ["TURNSTILE_FAILED", /Não conseguimos confirmar que você é uma pessoa/],
    ["INVALID_PAYLOAD", /Alguns dados não são válidos/],
    ["WRONG_LINK_TYPE", /Esse link é de outro tipo/],
    ["NETWORK", /Sem conexão/],
    ["UNKNOWN", /Não foi possível concluir/],
  ] as const)("shows a specific message for %s and keeps the typed data", async (code, message) => {
    const user = userEvent.setup();
    mocks.submitReport.mockResolvedValue({ ok: false, code });
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Spam ou conteúdo abusivo");
    await paste(
      user,
      within(dialog).getByRole("textbox", { name: /Detalhes/ }),
      "Mensagens de spam",
    );
    await user.click(submitButton(dialog, "Enviar denúncia"));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(within(dialog).getByRole("textbox", { name: /Detalhes/ })).toHaveValue(
      "Mensagens de spam",
    );
    expect(submitButton(dialog, "Enviar denúncia")).toBeEnabled();
  });

  it("explains a status change, asks for the reason again and refreshes the group", async () => {
    const user = userEvent.setup();
    mocks.submitReport.mockResolvedValue({ ok: false, code: "GROUP_STATUS_CHANGED" });
    renderReport();
    const dialog = await open(user, "open-active");
    await waitFor(() => expect(mocks.fetchGroups).toHaveBeenCalledTimes(1));
    await pick(user, dialog, "O grupo está lotado");
    await user.click(submitButton(dialog, "Avisar que está lotado"));

    expect(
      await within(dialog).findByText("O estado do grupo mudou. Escolha o motivo de novo."),
    ).toBeInTheDocument();
    await waitFor(() => expect(mocks.fetchGroups).toHaveBeenCalledTimes(2));
    for (const radio of within(dialog).getAllByRole("radio")) {
      expect(radio).not.toBeChecked();
    }
  });

  it("recomputes the reasons from the refreshed status", async () => {
    const user = userEvent.setup();
    mocks.submitReport.mockResolvedValue({ ok: false, code: "GROUP_STATUS_CHANGED" });
    renderReport();
    const dialog = await open(user, "open-active");
    await waitFor(() => expect(mocks.fetchGroups).toHaveBeenCalledTimes(1));
    mocks.fetchGroups.mockResolvedValue([{ ...activeGroup, status: "full" } satisfies Group]);
    await pick(user, dialog, "O grupo está lotado");
    await user.click(submitButton(dialog, "Avisar que está lotado"));

    expect(
      await within(dialog).findByRole("radio", { name: "O grupo não está mais lotado" }),
    ).toBeInTheDocument();
    expect(queryReason(dialog, "O grupo está lotado")).not.toBeInTheDocument();
  });

  it("disables submit when the group is no longer available", async () => {
    const user = userEvent.setup();
    mocks.submitReport.mockResolvedValue({ ok: false, code: "GROUP_NOT_AVAILABLE" });
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "O grupo está lotado");
    await user.click(submitButton(dialog, "Avisar que está lotado"));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(/não está mais disponível/);
    expect(submitButton(dialog, "Avisar que está lotado")).toBeDisabled();
  });
});

describe("footer flow", () => {
  async function openPicker(user: User): Promise<HTMLElement> {
    const dialog = await open(user, "open-picker");
    await waitFor(() => expect(mocks.fetchGroups).toHaveBeenCalled());
    return dialog;
  }

  it("keeps Continuar disabled until a group is chosen", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await openPicker(user);

    expect(within(dialog).getByRole("button", { name: "Continuar" })).toBeDisabled();
  });

  it("matches an accent free query to the accented category without a new request", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    renderReport();
    const dialog = await openPicker(user);
    const calls = mocks.fetchGroups.mock.calls.length;

    await user.click(within(dialog).getByRole("combobox", { name: "Grupo ou canal" }));
    await user.type(await screen.findByPlaceholderText("Buscar pelo nome"), "educacao");

    expect(await screen.findByRole("option", { name: /Cálculo/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Vôlei/ })).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mocks.fetchGroups).toHaveBeenCalledTimes(calls);
  });

  it("lists only the groups of the cached public list", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await openPicker(user);
    await user.click(within(dialog).getByRole("combobox", { name: "Grupo ou canal" }));

    expect(await screen.findAllByRole("option")).toHaveLength(groups.length);
  });

  it("binds the chosen group and continues into the report form, with Back", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await openPicker(user);
    await user.click(within(dialog).getByRole("combobox", { name: "Grupo ou canal" }));
    await user.click(await screen.findByRole("option", { name: /Vôlei/ }));
    await user.click(within(dialog).getByRole("button", { name: "Continuar" }));

    expect(await within(dialog).findByText("Vôlei")).toBeInTheDocument();
    expect(reasonRadio(dialog, "O grupo não está mais lotado")).toBeInTheDocument();
    expect(queryReason(dialog, "O grupo está lotado")).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Voltar" }));

    expect(within(dialog).getByRole("combobox", { name: "Grupo ou canal" })).toBeInTheDocument();
  });

  it("offers no Back button when opened from a group", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");

    expect(within(dialog).queryByRole("button", { name: "Voltar" })).not.toBeInTheDocument();
  });
});

describe("accessibility", () => {
  it("has no violations in the form", async () => {
    const user = userEvent.setup();
    renderReport();
    const dialog = await open(user, "open-active");
    await pick(user, dialog, "Quero remover meu grupo");

    expect(await axe(dialog)).toHaveNoViolations();
  });
});
