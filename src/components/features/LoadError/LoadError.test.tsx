import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { LoadError } from "@/components/features/LoadError/LoadError";
import "@/i18n";

describe("LoadError", () => {
  it("announces the failure with a title, a hint and a retry button", () => {
    render(<LoadError onRetry={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a lista");
    expect(screen.getByText("Verifique sua conexão e tente de novo.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeEnabled();
  });

  it("calls onRetry when the button is pressed", async () => {
    const onRetry = vi.fn();
    render(<LoadError onRetry={onRetry} />);

    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<LoadError onRetry={vi.fn()} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
