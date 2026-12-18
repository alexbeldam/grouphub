import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useImperativeHandle, useState, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GroupDetail } from "@/components/features/GroupDetail/GroupDetail";
import ptBR from "@/locales/pt-BR.json";
import type { InviteResult } from "@/services/invite";
import type { Group } from "@/types/domain";
import { makeGroup } from "@/utils/testFactories";
import "@/i18n";

const requestInviteMock = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<InviteResult>>());

vi.mock("@/services/invite", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/invite")>()),
  requestInvite: requestInviteMock,
}));

vi.mock("@/components/features/Turnstile/Turnstile", () => ({
  Turnstile: function FakeTurnstile({ ref }: { ref: Ref<unknown> }) {
    useImperativeHandle(ref, () => ({ getToken: () => Promise.resolve("token-1") }));
    return null;
  },
}));

const NOW = new Date("2026-06-10T12:00:00.000Z");
const INVITE_URL = "https://chat.whatsapp.com/secret-code";

interface FakeTab {
  opener: unknown;
}

let tab: FakeTab;
let openMock: ReturnType<typeof vi.fn>;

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

beforeEach(() => {
  tab = { opener: "window" };
  openMock = vi.fn(() => tab);
  vi.stubGlobal("open", openMock);
  stubViewport(true);
  requestInviteMock.mockReset();
  sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderDetail(group: Group | null, onClose = vi.fn(), onReport = vi.fn()) {
  const view = render(
    <GroupDetail group={group} now={NOW} onClose={onClose} onReport={onReport} />,
  );
  return { onClose, onReport, ...view };
}

const joinButton = (name: RegExp = /Entrar no grupo|Seguir canal|Abrindo/) =>
  screen.getByRole("button", { name });

describe("GroupDetail content", () => {
  it("renders nothing without a group", () => {
    renderDetail(null);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows title, description, category and the pt-BR updated date", () => {
    renderDetail(
      makeGroup({
        name: "Cálculo 1",
        description: "Dúvidas da disciplina",
        updated_at: "2026-06-10T12:00:00.000Z",
      }),
    );

    const dialog = screen.getByRole("dialog", { name: "Cálculo 1" });
    expect(dialog).toHaveTextContent("Dúvidas da disciplina");
    expect(dialog).toHaveTextContent("Categoria");
    expect(dialog).toHaveTextContent("Geral");
    expect(dialog).toHaveTextContent("Atualizado em");
    expect(dialog).toHaveTextContent("10/06/2026");
  });

  it.each([
    [true, "Nosso", "De terceiros"],
    [false, "De terceiros", "Nosso"],
  ])("shows the administration badge for is_official=%s", (isOfficial, shown, hidden) => {
    renderDetail(makeGroup({ is_official: isOfficial }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(shown)).toBeInTheDocument();
    expect(within(dialog).queryByText(hidden)).not.toBeInTheDocument();
  });

  it("shows the Channel chip only for channels", () => {
    const { unmount } = renderDetail(makeGroup({ kind: "channel" }));
    expect(screen.getByText("Canal")).toBeInTheDocument();
    unmount();

    renderDetail(makeGroup({ kind: "group" }));
    expect(screen.queryByText("Canal")).not.toBeInTheDocument();
  });

  it("shows the New chip for a recently listed active group", () => {
    renderDetail(makeGroup({ listed_at: "2026-06-09T12:00:00.000Z" }));

    expect(screen.getByText("Novo")).toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    const { onClose } = renderDetail(makeGroup());

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalled();
  });

  it("closes from the close button", async () => {
    const { onClose } = renderDetail(makeGroup());

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onClose).toHaveBeenCalled();
  });

  it("uses a centered dialog from 640px", () => {
    renderDetail(makeGroup());

    expect(document.querySelector("[data-slot='dialog-content']")).not.toBeNull();
    expect(document.querySelector("[data-slot='drawer-content']")).toBeNull();
  });

  it("uses a bottom sheet below 640px", () => {
    stubViewport(false);
    renderDetail(makeGroup());

    expect(document.querySelector("[data-slot='drawer-content']")).not.toBeNull();
    expect(document.querySelector("[data-slot='dialog-content']")).toBeNull();
  });

  it("returns focus to the opener when closed", async () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type='button' onClick={() => setOpen(true)}>
            abrir
          </button>
          <GroupDetail
            group={open ? makeGroup() : null}
            now={NOW}
            onClose={() => setOpen(false)}
            onReport={vi.fn()}
          />
        </>
      );
    }
    render(<Host />);

    await userEvent.click(screen.getByRole("button", { name: "abrir" }));
    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(screen.getByRole("button", { name: "abrir" })).toHaveFocus());
  });
});

describe("GroupDetail status variants", () => {
  it("enables Join for an active group and Follow for a channel", () => {
    const { unmount } = renderDetail(makeGroup({ status: "active", kind: "group" }));
    expect(joinButton(/Entrar no grupo/)).toBeEnabled();
    unmount();

    renderDetail(makeGroup({ status: "active", kind: "channel" }));
    expect(joinButton(/Seguir canal/)).toBeEnabled();
  });

  it("disables Join, explains the member limit and offers the not-full report when full", () => {
    renderDetail(makeGroup({ status: "full" }));

    expect(joinButton(/Entrar no grupo/)).toBeDisabled();
    expect(screen.getByRole("note")).toHaveTextContent(
      "Este grupo atingiu o limite de participantes do WhatsApp. Se houver vaga, avise a gente.",
    );
    expect(screen.getByRole("button", { name: /Avisar que não está mais lotado/ })).toBeEnabled();
  });

  it("disables Join and offers a new link submission when the link is broken", () => {
    renderDetail(makeGroup({ status: "link_broken" }));

    expect(joinButton(/Entrar no grupo/)).toBeDisabled();
    expect(screen.getByRole("note")).toHaveTextContent(
      "O link de convite deste grupo não funciona mais. Se você tem o link novo, envie para a gente.",
    );
    expect(screen.getByRole("button", { name: /Enviar novo link/ })).toBeEnabled();
  });

  it("opens the report flow bound to the group from the report button", async () => {
    const user = userEvent.setup();
    const group = makeGroup();
    const { onReport, onClose } = renderDetail(group);

    await user.click(screen.getByRole("button", { name: "Informar um problema" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onReport).toHaveBeenCalledWith(group, undefined);
  });

  it("opens the report flow on the no longer full reason from a full group", async () => {
    const user = userEvent.setup();
    const group = makeGroup({ status: "full" });
    const { onReport, onClose } = renderDetail(group);

    await user.click(screen.getByRole("button", { name: "Avisar que não está mais lotado" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onReport).toHaveBeenCalledWith(group, { reason: "not_full" });
  });

  it("opens the report flow on a new link from a broken group", async () => {
    const user = userEvent.setup();
    const group = makeGroup({ status: "link_broken" });
    const { onReport, onClose } = renderDetail(group);

    await user.click(screen.getByRole("button", { name: "Enviar novo link" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onReport).toHaveBeenCalledWith(group, { reason: "broken_link", linkChoice: "have" });
  });

  it("keeps the report button available in every status", () => {
    for (const status of ["active", "full", "link_broken"] as const) {
      const { unmount } = renderDetail(makeGroup({ status }));
      expect(screen.getByRole("button", { name: "Informar um problema" })).toBeEnabled();
      unmount();
    }
  });

  it("shows the not-allowed cursor on every disabled action and no hover or press feedback", () => {
    renderDetail(makeGroup({ status: "full" }));

    const disabled = screen
      .getAllByRole("button")
      .filter((button) => button.hasAttribute("disabled"));

    expect(disabled).toHaveLength(1);
    disabled.forEach((button) => {
      expect(button).toHaveClass("disabled:cursor-not-allowed");
      expect(button).not.toHaveClass("disabled:pointer-events-none");
    });
  });

  it("keeps the dialog within the viewport and scrolls it with its padding", () => {
    renderDetail(makeGroup());

    const dialog = screen.getByRole("dialog");
    const scroller = dialog.firstElementChild;

    expect(dialog).toHaveClass("max-h-[calc(100dvh-2rem)]", "flex-col", "p-0");
    expect(dialog).not.toHaveClass("overflow-y-auto");
    expect(scroller).toHaveClass("overflow-y-auto", "p-4", "sm:p-5");
  });

  it.each(["full", "link_broken"] as const)(
    "never opens a tab or calls the server for a %s group",
    async (status) => {
      renderDetail(makeGroup({ status }));

      await userEvent.click(joinButton(/Entrar no grupo/));

      expect(openMock).not.toHaveBeenCalled();
      expect(requestInviteMock).not.toHaveBeenCalled();
    },
  );

  it("updates the controls in place when the group status changes while open", () => {
    const { rerender } = renderDetail(makeGroup({ status: "active" }));
    expect(joinButton(/Entrar no grupo/)).toBeEnabled();

    rerender(
      <GroupDetail
        group={makeGroup({ status: "link_broken" })}
        now={NOW}
        onClose={vi.fn()}
        onReport={vi.fn()}
      />,
    );

    expect(joinButton(/Entrar no grupo/)).toBeDisabled();
  });
});

describe("GroupDetail join flow", () => {
  it("opens the invite in the new tab and never exposes it to the page", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    renderDetail(makeGroup({ id: "group-9" }));

    await userEvent.click(joinButton());

    await waitFor(() => expect(openMock).toHaveBeenCalledWith(INVITE_URL, "_blank"));
    expect(tab.opener).toBeNull();
    expect(requestInviteMock).toHaveBeenCalledWith("group-9", "token-1");
    expect(document.body.innerHTML).not.toContain("secret-code");
    expect(document.querySelector("a[href]")).toBeNull();
    expect(JSON.stringify({ ...sessionStorage })).not.toContain("secret-code");
  });

  it("opens no placeholder tab while the invite is being requested", async () => {
    requestInviteMock.mockReturnValue(new Promise(() => undefined));
    renderDetail(makeGroup());

    await userEvent.click(joinButton());
    await screen.findByRole("button", { name: /Abrindo/ });

    expect(openMock).not.toHaveBeenCalled();
  });

  it("offers an Open in WhatsApp link when the browser blocks the new tab", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    openMock.mockReturnValue(null);
    renderDetail(makeGroup());

    await userEvent.click(joinButton());

    const link = await screen.findByRole("link", { name: "Abrir no WhatsApp" });
    expect(link).toHaveAttribute("href", INVITE_URL);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("h-11");
    expect(screen.queryByRole("button", { name: /Entrar no grupo/ })).not.toBeInTheDocument();
  });

  it("returns to the Join button after the blocked link is used", async () => {
    requestInviteMock.mockResolvedValue({ ok: true, url: INVITE_URL });
    openMock.mockReturnValue(null);
    renderDetail(makeGroup());
    await userEvent.click(joinButton());

    await userEvent.click(await screen.findByRole("link", { name: "Abrir no WhatsApp" }));

    expect(await screen.findByRole("button", { name: /Entrar no grupo/ })).toBeEnabled();
    expect(document.body.innerHTML).not.toContain("secret-code");
  });

  it("shows no invite data before the click either", () => {
    renderDetail(makeGroup());

    expect(document.body.innerHTML).not.toMatch(/chat\.whatsapp\.com|whatsapp\.com\/channel/);
  });

  it("disables the button with a busy state while the request is in flight", async () => {
    let finish: (value: InviteResult) => void = () => undefined;
    requestInviteMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderDetail(makeGroup());

    await userEvent.click(joinButton());

    const busy = await screen.findByRole("button", { name: /Abrindo/ });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute("aria-busy", "true");

    finish({ ok: true, url: INVITE_URL });
    await waitFor(() => expect(joinButton(/Entrar no grupo/)).toBeEnabled());
  });

  it.each([
    [
      "TURNSTILE_FAILED",
      "Não conseguimos confirmar que você é uma pessoa. Recarregue a página e tente de novo.",
    ],
    ["RATE_LIMITED", "Muitas tentativas seguidas. Tente de novo mais tarde."],
    [
      "GROUP_NOT_AVAILABLE",
      "Este grupo não está mais disponível. Atualize a lista para ver o estado atual.",
    ],
    ["NETWORK", "Sem conexão. Verifique a internet e tente de novo."],
    ["UNKNOWN", "Não foi possível abrir o convite. Tente de novo."],
  ] as const)("shows a specific message for %s and opens nothing", async (reason, message) => {
    requestInviteMock.mockResolvedValue({ ok: false, reason });
    renderDetail(makeGroup());

    await userEvent.click(joinButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(openMock).not.toHaveBeenCalled();
  });

  it("turns the primary button into the only retry control and keeps the alert button-free", async () => {
    requestInviteMock.mockResolvedValue({ ok: false, reason: "NETWORK" });
    renderDetail(makeGroup());
    await userEvent.click(joinButton());

    const alert = await screen.findByRole("alert");
    const retry = screen.getByRole("button", { name: "Tentar de novo" });

    expect(screen.getAllByRole("button", { name: /Tentar de novo/ })).toHaveLength(1);
    expect(within(alert).queryByRole("button")).not.toBeInTheDocument();
    expect(retry).toBeEnabled();
    expect(retry).toHaveAttribute("data-variant", "default");
    expect(alert.nextElementSibling).toContainElement(retry);
    expect(alert).toHaveClass("mb-2");
  });

  it("keeps the notice and shows the loading state during the retry", async () => {
    requestInviteMock.mockResolvedValueOnce({ ok: false, reason: "NETWORK" });
    let finish: (value: InviteResult) => void = () => undefined;
    requestInviteMock.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    renderDetail(makeGroup());
    await userEvent.click(joinButton());

    await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    const busy = await screen.findByRole("button", { name: /Abrindo/ });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Sem conexão.");

    finish({ ok: true, url: INVITE_URL });
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it.each([
    ["group", "Entrar no grupo"],
    ["channel", "Seguir canal"],
  ] as const)("restores the %s label after a successful retry", async (kind, label) => {
    requestInviteMock.mockResolvedValueOnce({ ok: false, reason: "NETWORK" });
    requestInviteMock.mockResolvedValueOnce({ ok: true, url: INVITE_URL });
    renderDetail(makeGroup({ kind }));
    await userEvent.click(joinButton());

    await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => expect(openMock).toHaveBeenCalledWith(INVITE_URL, "_blank"));
    expect(await screen.findByRole("button", { name: label })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("disables the primary with its normal label when the group is no longer available", async () => {
    requestInviteMock.mockResolvedValue({ ok: false, reason: "GROUP_NOT_AVAILABLE" });
    renderDetail(makeGroup());
    await userEvent.click(joinButton());

    await screen.findByRole("alert");

    expect(screen.getByRole("button", { name: "Entrar no grupo" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).not.toBeInTheDocument();
  });
});

describe("GroupDetail explanations", () => {
  it("offers a status and an ownership explanation for a group, and none for Channel", () => {
    renderDetail(makeGroup({ kind: "group", is_official: true }));

    expect(screen.getByRole("button", { name: "O que significa Ativo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "O que significa Nosso" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "O que significa Canal" })).not.toBeInTheDocument();
  });

  it("offers a Channel explanation for channels", async () => {
    renderDetail(makeGroup({ kind: "channel", status: "active", is_official: false }));

    await userEvent.click(screen.getByRole("button", { name: "O que significa Canal" }));

    expect(screen.getByText(ptBR.tips.channel)).toBeVisible();
    expect(screen.queryByText(ptBR.tips.status.full)).not.toBeInTheDocument();
  });

  it.each([
    ["full", "Lotado", ptBR.tips.status.full],
    ["link_broken", "Link quebrado", ptBR.tips.status.link_broken],
  ] as const)("explains the %s status with its own definition", async (status, term, text) => {
    renderDetail(makeGroup({ status }));

    await userEvent.click(screen.getByRole("button", { name: `O que significa ${term}` }));

    expect(screen.getByText(text)).toBeVisible();
  });

  it.each([
    ["Dialog", true],
    ["Drawer", false],
  ])("keeps the %s open while an explanation opens and closes", async (_name, isWide) => {
    stubViewport(isWide);
    const { onClose } = renderDetail(makeGroup({ is_official: true }));
    const trigger = screen.getByRole("button", { name: "O que significa Nosso" });

    await userEvent.click(trigger);
    expect(screen.getByText(ptBR.tips.ownership.official)).toBeVisible();
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByText(ptBR.tips.ownership.official)).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
