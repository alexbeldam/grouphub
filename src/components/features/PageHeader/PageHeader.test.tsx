import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PageHeader } from "@/components/features/PageHeader/PageHeader";
import ptBR from "@/locales/pt-BR.json";
import "@/i18n";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderWithTheme(ui: ReactElement) {
  return render(
    <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
      {ui}
    </ThemeProvider>,
  );
}

describe("PageHeader", () => {
  it("renders a single h1 named GroupHub", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "GroupHub" })).toBeInTheDocument();
  });

  it("colors only the Hub part of the wordmark with the primary token", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    expect(screen.getByText("Hub")).toHaveClass("text-primary");
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveClass("text-primary");
  });

  it("offers an About button that is labeled and a 44px target", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    const button = screen.getByRole("button", { name: "Sobre e regras" });

    expect(button).not.toHaveAttribute("aria-disabled");
    expect(button).toHaveClass(
      "size-11",
      "text-foreground",
      "enabled:hover:bg-muted",
      "enabled:active:bg-secondary",
    );
  });

  it("calls onOpenAbout on click and on keyboard activation", async () => {
    const user = userEvent.setup();
    const onOpenAbout = vi.fn();
    renderWithTheme(<PageHeader onOpenAbout={onOpenAbout} onSuggest={vi.fn()} />);

    await user.tab();
    await user.tab();
    await user.tab();
    const button = screen.getByRole("button", { name: "Sobre e regras" });

    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    await user.click(button);

    expect(onOpenAbout).toHaveBeenCalledTimes(2);
  });

  it("renders the mission subtitle from the locale clamped to two lines", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    const subtitle = screen.getByText(ptBR.header.subtitle);

    expect(subtitle).toHaveClass("line-clamp-2", "max-w-[60ch]", "text-muted-foreground");
    expect(subtitle).toHaveTextContent("UFMG");
  });
});

describe("PageHeader Suggest entry", () => {
  it("orders the Suggest pill before the theme toggle and the About button", async () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    await screen.findByRole("button", { name: "Mudar para o tema claro" });
    const names = screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"));

    expect(names).toEqual(["Sugerir grupo", "Mudar para o tema claro", null]);
    expect(screen.getAllByRole("button")[2]).toHaveTextContent("Sobre e regras");
  });

  it("gives every header control a 44px target", async () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    await screen.findByRole("button", { name: "Mudar para o tema claro" });

    expect(screen.getByRole("button", { name: "Sugerir grupo" })).toHaveClass("h-11");
    expect(screen.getByRole("button", { name: "Mudar para o tema claro" })).toHaveClass("size-11");
    expect(screen.getByRole("button", { name: "Sobre e regras" })).toHaveClass("size-11");
  });

  it("styles the Suggest button as the primary pill", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Sugerir grupo" })).toHaveClass(
      "rounded-full",
      "pl-3",
      "pr-3.5",
      "bg-primary",
    );
  });

  it("shortens the label inside a narrow container but keeps the accessible name", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    const button = screen.getByRole("button", { name: "Sugerir grupo" });

    const full = screen.getByText("Sugerir grupo", { selector: "span" });
    const short = screen.getByText("Sugerir", { selector: "span" });

    expect(button).toContainElement(full);
    expect(full).toHaveClass("@max-[350px]:hidden");
    expect(short).toHaveClass("hidden", "@max-[350px]:inline");
  });

  it("drops the label to an icon below 300px and lets the actions wrap instead of overflowing", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    const short = screen.getByText("Sugerir", { selector: "span" });
    const row = screen.getByRole("heading", { level: 1 }).parentElement;

    expect(short).toHaveClass("@max-[300px]:hidden");
    expect(row).toHaveClass("flex-wrap");
  });

  it("calls onSuggest when activated", async () => {
    const user = userEvent.setup();
    const onSuggest = vi.fn();
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={onSuggest} />);

    await user.click(screen.getByRole("button", { name: "Sugerir grupo" }));

    expect(onSuggest).toHaveBeenCalledTimes(1);
  });
});

describe("PageHeader focus ring", () => {
  it("keeps the focus ring visible on the About button", () => {
    renderWithTheme(<PageHeader onOpenAbout={vi.fn()} onSuggest={vi.fn()} />);

    const button = screen.getByRole("button", { name: "Sobre e regras" });

    expect(button).toHaveClass("focus-visible:outline-2");
    expect(button).not.toHaveClass("outline-none");
    expect(button).not.toHaveClass("outline-hidden");
  });
});
