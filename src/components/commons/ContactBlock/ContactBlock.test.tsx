import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactBlock } from "@/components/commons/ContactBlock/ContactBlock";
import { expectRingOnVisibleShape } from "@/test/focusRing";
import "@/i18n";

function renderBlock(phone: string, consented = true) {
  return render(<ContactBlock label='Contato do admin' phone={phone} isConsented={consented} />);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ContactBlock", () => {
  it("shows the label and the number formatted for reading", () => {
    renderBlock("+5531999998888");

    expect(screen.getByText("Contato do admin")).toBeInTheDocument();
    expect(screen.getByText("+55 31 99999 8888")).toBeInTheDocument();
  });

  it("links to the chat with the digits only", () => {
    renderBlock("+5531999998888");

    expect(screen.getByRole("link", { name: /Abrir conversa/ })).toHaveAttribute(
      "href",
      "https://wa.me/5531999998888",
    );
  });

  it("opens the chat in a new tab without leaking the opener", () => {
    renderBlock("+5531999998888");

    const link = screen.getByRole("link", { name: /Abrir conversa/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("offers the number without the 9 for a mobile that has it", () => {
    renderBlock("+5531999998888");

    expect(screen.getByRole("link", { name: "Tentar sem o 9" })).toHaveAttribute(
      "href",
      "https://wa.me/553199998888",
    );
  });

  it("draws the focus ring around the alternate link text, not its 44px box", () => {
    renderBlock("+5531999998888");

    expectRingOnVisibleShape(screen.getByRole("link", { name: "Tentar sem o 9" }));
  });

  it("offers no alternate link for numbers that are not 9-digit Brazilian mobiles", () => {
    const { unmount } = renderBlock("+14155552671");
    expect(screen.queryByRole("link", { name: /Tentar/ })).not.toBeInTheDocument();
    unmount();

    renderBlock("+351912345678");
    expect(screen.queryByRole("link", { name: /Tentar/ })).not.toBeInTheDocument();
  });

  it("notes the consent only when it was recorded", () => {
    const { unmount } = renderBlock("+5531999998888", true);
    expect(screen.getByText("Aceitou ser contatado(a) neste número.")).toBeInTheDocument();
    unmount();

    renderBlock("+5531999998888", false);
    expect(screen.queryByText("Aceitou ser contatado(a) neste número.")).not.toBeInTheDocument();
  });

  it("never writes the number to the console", () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    renderBlock("+5531999998888");

    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });

  it("keeps the number on one line", () => {
    renderBlock("+5531999998888");

    expect(screen.getByText("+55 31 99999 8888")).toHaveClass("whitespace-nowrap");
  });
});
