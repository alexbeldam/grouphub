import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "@/components/features/EmptyState/EmptyState";
import "@/i18n";

describe("EmptyState", () => {
  it("explains that nothing matched and how to recover", () => {
    render(<EmptyState />);

    expect(screen.getByRole("heading", { name: "Nenhum grupo encontrado" })).toBeInTheDocument();
    expect(screen.getByText(/Tente outros termos ou limpe os filtros/)).toBeInTheDocument();
  });

  it("offers a secondary suggest button that calls the shared handler", async () => {
    const user = userEvent.setup();
    const onSuggest = vi.fn();
    render(<EmptyState onSuggest={onSuggest} />);

    const button = screen.getByRole("button", { name: "Sugerir um grupo" });

    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("data-variant", "secondary");
    expect(button).toHaveClass("h-11");

    await user.click(button);

    expect(onSuggest).toHaveBeenCalledTimes(1);
  });

  it("disables the suggest button and labels it as coming soon without a handler", () => {
    render(<EmptyState />);

    const button = screen.getByRole("button", { name: /Sugerir um grupo/ });

    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("Em breve");
  });
});
