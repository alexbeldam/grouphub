import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  SearchHeader,
  type SearchHeaderProps,
} from "@/components/features/SearchHeader/SearchHeader";
import { EMPTY_FILTERS } from "@/utils/filterGroups";
import "@/i18n";

function renderHeader(overrides: Partial<SearchHeaderProps> = {}) {
  const props: SearchHeaderProps = {
    query: "",
    onQueryChange: vi.fn(),
    filters: EMPTY_FILTERS,
    onToggleKind: vi.fn(),
    onToggleAvailability: vi.fn(),
    onToggleOwnership: vi.fn(),
    onReset: vi.fn(),
    isFiltering: false,
    disabled: false,
    ...overrides,
  };
  render(<SearchHeader {...props} />);
  return props;
}

const searchbox = () => screen.getByRole("searchbox", { name: "Buscar grupos e canais" });

describe("SearchHeader search", () => {
  it("reports each typed character", async () => {
    const { onQueryChange } = renderHeader();

    await userEvent.type(searchbox(), "ab");

    expect(onQueryChange).toHaveBeenNthCalledWith(1, "a");
    expect(onQueryChange).toHaveBeenNthCalledWith(2, "b");
  });

  it("shows no clear button while the query is empty", () => {
    renderHeader();
    expect(screen.queryByRole("button", { name: "Limpar busca" })).not.toBeInTheDocument();
  });

  it("clears the query from the clear button", async () => {
    const { onQueryChange } = renderHeader({ query: "calc", isFiltering: true });

    await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(onQueryChange).toHaveBeenCalledWith("");
  });

  it("disables the input and every pill while there is no data", () => {
    renderHeader({ disabled: true });

    expect(searchbox()).toBeDisabled();
    for (const pill of screen.getAllByRole("button", { pressed: false })) {
      expect(pill).toBeDisabled();
    }
  });
});

describe("SearchHeader disabled affordance", () => {
  it("shows a not-allowed cursor and no hover feedback on disabled pills", () => {
    renderHeader({ disabled: true });

    for (const pill of screen.getAllByRole("button", { pressed: false })) {
      expect(pill).toHaveClass("disabled:cursor-not-allowed");
      expect(pill).not.toHaveClass("hover:bg-muted");
      expect(pill).toHaveClass("enabled:hover:bg-muted");
    }
  });

  it("shows a not-allowed cursor on the disabled search field", () => {
    renderHeader({ disabled: true });

    expect(searchbox()).toHaveClass("disabled:cursor-not-allowed");
    expect(searchbox().closest("[data-slot='input-group']")).toHaveClass(
      "data-[disabled=true]:cursor-not-allowed",
    );
  });
});

describe("SearchHeader keyboard", () => {
  it("focuses the search when / is pressed outside inputs", async () => {
    renderHeader();

    await userEvent.keyboard("/");

    expect(searchbox()).toHaveFocus();
  });

  it("does not type the slash into the search when it focuses it", async () => {
    const { onQueryChange } = renderHeader();

    await userEvent.keyboard("/");

    expect(onQueryChange).not.toHaveBeenCalled();
  });

  it("ignores / while another input has focus", async () => {
    renderHeader();
    const other = document.createElement("input");
    document.body.append(other);
    other.focus();

    await userEvent.keyboard("/");

    expect(searchbox()).not.toHaveFocus();
    other.remove();
  });

  it("ignores / while a dialog is open", async () => {
    renderHeader();
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    const button = document.createElement("button");
    dialog.append(button);
    document.body.append(dialog);
    button.focus();

    await userEvent.keyboard("/");

    expect(searchbox()).not.toHaveFocus();
    dialog.remove();
  });

  it("clears and blurs the search on Escape", async () => {
    const { onQueryChange } = renderHeader({ query: "calc", isFiltering: true });
    searchbox().focus();

    await userEvent.keyboard("{Escape}");

    expect(onQueryChange).toHaveBeenCalledWith("");
    expect(searchbox()).not.toHaveFocus();
  });
});

describe("SearchHeader filter pills", () => {
  it("offers the three pill groups in order", () => {
    renderHeader();

    const labels = screen.getAllByRole("button", { pressed: false }).map((b) => b.textContent);

    expect(labels).toEqual([
      "Grupos",
      "Canais",
      "Somente ativos",
      "Lotado",
      "Link quebrado",
      "Nossos",
      "De terceiros",
    ]);
  });

  it("reports pill presses by group", async () => {
    const props = renderHeader();

    await userEvent.click(screen.getByRole("button", { name: "Canais" }));
    await userEvent.click(screen.getByRole("button", { name: "Lotado" }));
    await userEvent.click(screen.getByRole("button", { name: "Nossos" }));

    expect(props.onToggleKind).toHaveBeenCalledWith("channel");
    expect(props.onToggleAvailability).toHaveBeenCalledWith("full");
    expect(props.onToggleOwnership).toHaveBeenCalledWith("official");
  });

  it("marks the selected pill as pressed", () => {
    renderHeader({ filters: { ...EMPTY_FILTERS, ownership: "community" }, isFiltering: true });

    expect(screen.getByRole("button", { name: "De terceiros", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nossos", pressed: false })).toBeInTheDocument();
  });

  it("hides Full while Channels is selected", () => {
    renderHeader({ filters: { ...EMPTY_FILTERS, kind: "channel" }, isFiltering: true });

    expect(screen.queryByRole("button", { name: "Lotado" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Somente ativos" })).toBeInTheDocument();
  });

  it("hides Reset while nothing is active", () => {
    renderHeader();

    expect(screen.queryByRole("button", { name: "Limpar filtros" })).not.toBeInTheDocument();
  });

  it("calls onReset from the Reset button", async () => {
    const { onReset } = renderHeader({ isFiltering: true });

    await userEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));

    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
