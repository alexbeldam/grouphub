import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { AboutDialog } from "@/components/features/AboutDialog/AboutDialog";
import ptBR from "@/locales/pt-BR.json";
import { expectRingOnVisibleShape } from "@/test/focusRing";
import "@/i18n";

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
  stubViewport(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderDialog(open = true, onClose = vi.fn()) {
  const view = render(<AboutDialog open={open} onClose={onClose} />);
  return { onClose, ...view };
}

describe("AboutDialog content", () => {
  it("renders nothing while closed", () => {
    renderDialog(false);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is a dialog titled Sobre e regras", () => {
    renderDialog();

    expect(screen.getByRole("dialog", { name: "Sobre e regras" })).toBeInTheDocument();
  });

  it("states the mission as maintained by independent students", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByRole("heading", { name: "Sobre" })).toBeInTheDocument();
    expect(dialog).toHaveTextContent(/mantido por um grupo independente de estudantes/);
  });

  it("disclaims any tie to UFMG and says third-party groups are moderated by their admins", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByRole("heading", { name: "Aviso" })).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      /sem vínculo, patrocínio ou aprovação da Universidade Federal de Minas Gerais \(UFMG\)/,
    );
    expect(dialog).toHaveTextContent(/moderados de forma independente pelos seus administradores/);
  });

  it("disclaims any affiliation with Meta and WhatsApp", () => {
    renderDialog();

    expect(screen.getByRole("dialog")).toHaveTextContent(/não é afiliado à Meta nem ao WhatsApp/);
  });

  it("states the editorial discretion to review, approve or remove listings", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByRole("heading", { name: "Critério editorial" })).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      /revisar, aprovar ou remover listagens para manter o diretório seguro, relevante e confiável/,
    );
  });

  it("lists the five community rules with none emphasized", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog");
    const section = within(dialog).getByRole("heading", { name: "Regras da comunidade" });
    const rules = within(section.parentElement as HTMLElement).getAllByRole("listitem");

    expect(rules).toHaveLength(5);
    expect(rules[0]).toHaveTextContent(ptBR.about.rules.onlyWhatsapp);
    expect(rules[1]).toHaveTextContent(
      /iniciativas privadas que lucram com a comunidade estudantil/,
    );
    expect(rules[2]).toHaveTextContent(/spam, ódio, assédio/);
    expect(rules[3]).toHaveTextContent(/lotado/);
    expect(rules[4]).toHaveTextContent(/denúncias falsas nem envios automáticos/);
    rules.forEach((rule) => expect(rule).not.toHaveClass("font-semibold"));
  });

  it("leaves the admin-only submission rule to the suggestion flow", () => {
    renderDialog();

    expect(screen.getByRole("dialog")).not.toHaveTextContent(/peça ao admin/i);
  });

  it("mentions the recorded consent to be contacted in the privacy text", () => {
    renderDialog();

    expect(screen.getByRole("dialog")).toHaveTextContent(
      /consentimento registrado para ser contatado\(a\)/,
    );
  });

  it("explains what is collected, who sees it and that it is deleted once handled", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByRole("heading", { name: "Privacidade" })).toBeInTheDocument();
    expect(dialog).toHaveTextContent(/número de WhatsApp/);
    expect(dialog).toHaveTextContent(/hash/);
    expect(dialog).toHaveTextContent(/Só os administradores do UFMGrupos/);
    expect(dialog).toHaveTextContent(/apagados de forma permanente/);
  });

  it("links the privacy contact to the address from the build variable", () => {
    renderDialog();

    expect(screen.getByRole("link", { name: "contact@example.test" })).toHaveAttribute(
      "href",
      "mailto:contact@example.test",
    );
  });

  it("draws the focus ring around the contact address, not its 44px box", () => {
    renderDialog();

    const link = screen.getByRole("link", { name: "contact@example.test" });

    expect(link).toHaveClass("min-h-11");
    expectRingOnVisibleShape(link);
  });

  it("renders as a bottom sheet below 640px with the same content", () => {
    stubViewport(false);
    renderDialog();

    const dialog = screen.getByRole("dialog", { name: "Sobre e regras" });

    expect(within(dialog).getByRole("heading", { name: "Privacidade" })).toBeInTheDocument();
  });
});

describe("AboutDialog behavior", () => {
  it("calls onClose from the close button", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDialog();

    const closeButton = screen.getByRole("button", { name: "Fechar" });

    expect(closeButton).toHaveClass("size-11");

    await user.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose on Escape", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDialog();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("returns focus to the element that opened it", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    function Harness({ open }: { open: boolean }) {
      return (
        <>
          <button type='button'>opener</button>
          <AboutDialog open={open} onClose={onClose} />
        </>
      );
    }

    const { rerender } = render(<Harness open={false} />);
    const opener = screen.getByRole("button", { name: "opener" });
    opener.focus();

    rerender(<Harness open />);
    await user.keyboard("{Escape}");
    rerender(<Harness open={false} />);

    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("has no accessibility violations", async () => {
    renderDialog();

    expect(await axe(screen.getByRole("dialog"))).toHaveNoViolations();
  });
});
