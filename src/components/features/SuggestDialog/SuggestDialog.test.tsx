import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SuggestDialog } from "@/components/features/SuggestDialog/SuggestDialog";
import { SuggestProvider } from "@/components/features/SuggestProvider/SuggestProvider";
import { Toaster } from "@/components/ui/sonner";
import { useSuggest } from "@/hooks/suggest";
import ptBR from "@/locales/pt-BR.json";
import "@/i18n";

const turnstileRender = vi.hoisted(() => vi.fn());

vi.mock("@/services/groups", () => ({
  GROUPS_QUERY_KEY: ["groups"],
  fetchGroups: () => Promise.resolve([]),
}));

vi.mock("@/components/features/Turnstile/Turnstile", () => ({
  Turnstile: () => {
    turnstileRender();
    return null;
  },
}));

function stubViewport(isWide: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: isWide,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

function Opener() {
  const { openSuggest } = useSuggest();

  return (
    <button type='button' onClick={openSuggest}>
      opener
    </button>
  );
}

function renderDialog() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={client}>
      <SuggestProvider>
        <Opener />
        <SuggestDialog />
        <Toaster />
      </SuggestProvider>
    </QueryClientProvider>,
  );
}

async function openModal(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "opener" }));
  return screen.findByRole("dialog");
}

const expectedMessage = ptBR.member.message.replace(
  "{{url}}",
  `${window.location.origin}${import.meta.env.BASE_URL}`,
);

beforeEach(() => {
  stubViewport(true);
  turnstileRender.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SuggestDialog choose step", () => {
  it("opens on the choose step with the three options in order", async () => {
    const user = userEvent.setup();
    renderDialog();

    const dialog = await openModal(user);

    expect(within(dialog).getByRole("heading", { name: "Sugerir um grupo" })).toBeInTheDocument();
    expect(within(dialog).getByText("Quem é você neste pedido?")).toBeInTheDocument();
    const options = within(dialog)
      .getAllByRole("button")
      .map((button) => button.textContent ?? "")
      .filter((text) => /^(Sou|Tenho)/.test(text));
    expect(options).toHaveLength(3);
    expect(options[0]).toContain("Sou admin de um grupo ou canal");
    expect(options[1]).toContain("Sou membro do grupo");
    expect(options[2]).toContain("Tenho uma ideia de grupo");
  });

  it("shows the rules callout and no Back control", async () => {
    const user = userEvent.setup();
    renderDialog();

    const dialog = await openModal(user);

    expect(within(dialog).getByText(ptBR.suggest.rules.onlyWhatsapp)).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.suggest.rules.help)).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.suggest.rules.checkExisting)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Voltar" })).not.toBeInTheDocument();
  });

  it("keeps every option at least 44px tall", async () => {
    const user = userEvent.setup();
    renderDialog();

    const dialog = await openModal(user);

    const option = within(dialog).getByRole("button", { name: /Sou membro do grupo/ });
    expect(option).toHaveClass("min-h-18");
  });
});

describe("SuggestDialog form steps", () => {
  it.each([
    ["Sou admin de um grupo ou canal", "Sou admin", "Enviar para análise"],
    ["Tenho uma ideia de grupo", "Tenho uma ideia", "Enviar ideia"],
  ])("opens the form for %s and returns with Back", async (card, title, submitLabel) => {
    const user = userEvent.setup({ delay: null });
    renderDialog();
    const dialog = await openModal(user);

    await user.click(within(dialog).getByRole("button", { name: new RegExp(card) }));

    expect(within(dialog).getByRole("heading", { name: title })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: submitLabel })).toBeInTheDocument();
    expect(turnstileRender).toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Voltar" }));

    expect(within(dialog).getByRole("heading", { name: "Sugerir um grupo" })).toBeInTheDocument();
  });
});

describe("SuggestDialog member step", () => {
  async function openMember(user: ReturnType<typeof userEvent.setup>) {
    const dialog = await openModal(user);
    await user.click(within(dialog).getByRole("button", { name: /Sou membro do grupo/ }));
    return dialog;
  }

  it("shows the message with the site address and no route segment", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    renderDialog();

    const dialog = await openMember(user);

    const box = within(dialog).getByText(expectedMessage);
    expect(box).toHaveAttribute("tabindex", "0");
    expect(box.textContent).not.toContain("#");
    expect(within(dialog).getByRole("heading", { name: "Avise o admin" })).toBeInTheDocument();
    expect(within(dialog).queryByText(ptBR.suggest.rules.onlyWhatsapp)).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(turnstileRender).not.toHaveBeenCalled();
  });

  it("opens the wa.me share URL with noopener and noreferrer", async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    renderDialog();
    const dialog = await openMember(user);

    await user.click(within(dialog).getByRole("button", { name: "Compartilhar no WhatsApp" }));

    expect(openSpy).toHaveBeenCalledWith(
      `https://wa.me/?text=${encodeURIComponent(expectedMessage)}`,
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("copies the message and confirms with a toast", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...window.navigator, clipboard: { writeText } });
    renderDialog();
    const dialog = await openMember(user);

    await user.click(within(dialog).getByRole("button", { name: "Copiar mensagem" }));

    expect(writeText).toHaveBeenCalledWith(expectedMessage);
    expect(await screen.findByText("Mensagem copiada.")).toBeInTheDocument();
  });

  it("selects the text and shows the fallback toast without the Clipboard API", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("navigator", { ...window.navigator, clipboard: undefined });
    renderDialog();
    const dialog = await openMember(user);

    await user.click(within(dialog).getByRole("button", { name: "Copiar mensagem" }));

    expect(await screen.findByText("Texto selecionado. Copie manualmente.")).toBeInTheDocument();
    expect(window.getSelection()?.toString()).toBe(expectedMessage);
  });

  it("goes back to the choose step", async () => {
    const user = userEvent.setup();
    renderDialog();
    const dialog = await openMember(user);

    await user.click(within(dialog).getByRole("button", { name: "Voltar" }));

    expect(within(dialog).getByRole("heading", { name: "Sugerir um grupo" })).toBeInTheDocument();
    expect(within(dialog).queryByText(expectedMessage)).not.toBeInTheDocument();
  });
});

describe("SuggestDialog lifecycle", () => {
  it.each([true, false])("restores focus to the opener on Escape (wide: %s)", async (isWide) => {
    stubViewport(isWide);
    const user = userEvent.setup();
    renderDialog();
    const opener = screen.getByRole("button", { name: "opener" });

    await openModal(user);
    await user.keyboard("{Escape}");

    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("reopens on the choose step after being closed from another step", async () => {
    const user = userEvent.setup();
    renderDialog();
    const dialog = await openModal(user);
    await user.click(within(dialog).getByRole("button", { name: /Sou membro do grupo/ }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const reopened = await openModal(user);

    expect(within(reopened).getByRole("heading", { name: "Sugerir um grupo" })).toBeInTheDocument();
  });

  it("is a dialog below and above 640px", async () => {
    const user = userEvent.setup();
    const { unmount } = renderDialog();
    expect((await openModal(user)).getAttribute("data-slot")).toBe("dialog-content");
    unmount();

    stubViewport(false);
    renderDialog();
    await act(async () => undefined);
    expect((await openModal(user)).getAttribute("data-slot")).toBe("drawer-content");
  });
});
