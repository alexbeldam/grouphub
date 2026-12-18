import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Footer } from "@/components/features/Footer/Footer";
import { expectRingOnVisibleShape } from "@/test/focusRing";
import "@/i18n";

describe("Footer", () => {
  it("renders inside a contentinfo landmark that is not fixed or sticky", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    const footer = screen.getByRole("contentinfo");

    expect(footer).not.toHaveClass("fixed", "sticky");
  });

  it("states the project is independent and not tied to UFMG", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    expect(
      screen.getByText("Projeto independente de estudantes, sem vínculo com a UFMG."),
    ).toBeInTheDocument();
  });

  it("links to the contact email taken from the build variable", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    expect(screen.getByRole("link", { name: "contact@example.test" })).toHaveAttribute(
      "href",
      "mailto:contact@example.test",
    );
  });

  it("lets a long contact email break instead of widening the page", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    expect(screen.getByText("contact@example.test")).toHaveClass("break-all");
  });

  it("opens the About dialog from a 44px Sobre e regras button", async () => {
    const user = userEvent.setup();
    const onOpenAbout = vi.fn();
    render(<Footer onOpenAbout={onOpenAbout} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    const button = screen.getByRole("button", { name: "Sobre e regras" });

    expect(button).toHaveClass("min-h-11");

    await user.click(button);

    expect(onOpenAbout).toHaveBeenCalledTimes(1);
  });

  it("opens the request flow from a 44px Pedir atualização ou remoção button", async () => {
    const user = userEvent.setup();
    const onRequest = vi.fn();
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={onRequest} />);

    const button = screen.getByRole("button", { name: "Pedir atualização ou remoção" });

    expect(button).toHaveClass("min-h-11");

    await user.click(button);

    expect(onRequest).toHaveBeenCalledTimes(1);
  });

  it("places the Suggest link right after Sobre e regras and calls the shared handler", async () => {
    const user = userEvent.setup();
    const onSuggest = vi.fn();
    render(<Footer onOpenAbout={vi.fn()} onSuggest={onSuggest} onRequest={vi.fn()} />);

    const entries = [...screen.getByRole("navigation").querySelectorAll("button, a")];
    const suggest = screen.getByRole("button", { name: "Sugerir um grupo" });

    expect(entries[0]).toHaveTextContent("Sobre e regras");
    expect(entries[1]).toBe(suggest);
    expect(suggest).toHaveClass("min-h-11");

    await user.click(suggest);

    expect(onSuggest).toHaveBeenCalledTimes(1);
  });

  it("credits the author with a link to their GitHub profile", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    const link = screen.getByRole("link", { name: "Alex Souza" });

    expect(link).toHaveAttribute("href", "https://github.com/alexbeldam");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("invites visitors to the public repository from a link with a 44px hit area", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    const link = screen.getByRole("link", { name: "GitHub" });

    expect(link).toHaveAttribute("href", "https://github.com/alexbeldam/ufmgrupos");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("before:absolute", "before:-inset-y-[14.5px]");
    expect(link).not.toHaveClass("min-h-11");
  });

  it("writes the credit as one sentence and hides the decorative icon", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    const credit = screen.getByText(/Feito por/);

    expect(credit).toHaveTextContent(
      "Feito por Alex Souza · Código aberto no GitHub: dê uma estrela ou ajude a melhorar.",
    );
    expect(credit.closest("p")?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("never mentions the admin area", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    expect(screen.queryByText(/admin/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Footer focus ring", () => {
  it("draws the focus ring around the text of each navigation link, not its 44px box", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    const navigation = within(screen.getByRole("navigation"));

    for (const control of [
      ...navigation.getAllByRole("button"),
      ...navigation.getAllByRole("link"),
    ]) {
      expect(control).toHaveClass("min-h-11");
      expectRingOnVisibleShape(control);
    }
  });

  it("draws the focus ring around the credit link text while keeping a 44px hit area", () => {
    render(<Footer onOpenAbout={vi.fn()} onSuggest={vi.fn()} onRequest={vi.fn()} />);

    for (const name of ["Alex Souza", "GitHub"]) {
      const control = screen.getByRole("link", { name });

      expect(control).toHaveClass("before:absolute", "before:-inset-y-[14.5px]");
      expect(control).not.toHaveClass("min-h-11");
      expect(control).toHaveClass("focus-visible:outline-2");
      expect(control).not.toHaveClass("outline-none");
      expect(control).not.toHaveClass("outline-hidden");
    }
  });
});
