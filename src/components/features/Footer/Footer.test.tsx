import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Footer } from "@/components/features/Footer/Footer";
import "@/i18n";

describe("Footer", () => {
  it("renders inside a contentinfo landmark that is not fixed or sticky", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    const footer = screen.getByRole("contentinfo");

    expect(footer).not.toHaveClass("fixed", "sticky");
  });

  it("states the project is independent and not tied to UFMG", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    expect(
      screen.getByText("Projeto independente de estudantes, sem vínculo com a UFMG."),
    ).toBeInTheDocument();
  });

  it("links to the contact email taken from the build variable", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    expect(screen.getByRole("link", { name: "contact@example.test" })).toHaveAttribute(
      "href",
      "mailto:contact@example.test",
    );
  });

  it("opens the About dialog from a 44px Sobre e regras button", async () => {
    const user = userEvent.setup();
    const onOpenAbout = vi.fn();
    render(<Footer onOpenAbout={onOpenAbout} />);

    const button = screen.getByRole("button", { name: "Sobre e regras" });

    expect(button).toHaveClass("min-h-11");

    await user.click(button);

    expect(onOpenAbout).toHaveBeenCalledTimes(1);
  });

  it("shows the unbuilt request link as disabled and labeled as coming soon", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    const link = screen.getByRole("link", { name: /Pedir atualização ou remoção/ });

    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveTextContent("Em breve");
  });

  it("places the Suggest link right after Sobre e regras and calls the shared handler", async () => {
    const user = userEvent.setup();
    const onSuggest = vi.fn();
    render(<Footer onOpenAbout={vi.fn()} onSuggest={onSuggest} />);

    const entries = [...screen.getByRole("navigation").querySelectorAll("button, a")];
    const suggest = screen.getByRole("button", { name: "Sugerir um grupo" });

    expect(entries[0]).toHaveTextContent("Sobre e regras");
    expect(entries[1]).toBe(suggest);
    expect(suggest).toHaveClass("min-h-11");

    await user.click(suggest);

    expect(onSuggest).toHaveBeenCalledTimes(1);
  });

  it("shows the Suggest link as disabled and coming soon without a handler", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    const link = screen.getByRole("link", { name: /Sugerir um grupo/ });

    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveTextContent("Em breve");
  });

  it("credits the author with a link to their GitHub profile", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    const link = screen.getByRole("link", { name: "Alex Souza" });

    expect(link).toHaveAttribute("href", "https://github.com/alexbeldam");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("invites visitors to the public repository from a 44px link", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    const link = screen.getByRole("link", { name: "GitHub" });

    expect(link).toHaveAttribute("href", "https://github.com/alexbeldam/grouphub");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("min-h-11");
  });

  it("writes the credit as one sentence and hides the decorative icon", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    const credit = screen.getByText(/Feito por/);

    expect(credit).toHaveTextContent(
      "Feito por Alex Souza · Código aberto no GitHub: dê uma estrela ou ajude a melhorar.",
    );
    expect(credit.closest("p")?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("never mentions the admin area", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    expect(screen.queryByText(/admin/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Footer onOpenAbout={vi.fn()} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Footer focus ring", () => {
  it("keeps the focus ring visible on every link", () => {
    render(<Footer onOpenAbout={vi.fn()} />);

    for (const control of [...screen.getAllByRole("button"), ...screen.getAllByRole("link")]) {
      expect(control).toHaveClass("focus-visible:outline-2");
      expect(control).not.toHaveClass("outline-none");
      expect(control).not.toHaveClass("outline-hidden");
    }
  });
});
