import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { StaleNotice } from "@/components/features/StaleNotice/StaleNotice";
import "@/i18n";

describe("StaleNotice", () => {
  it("tells the user the data may be outdated through a status region", () => {
    render(<StaleNotice onRetry={vi.fn()} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Os dados podem estar desatualizados. Não foi possível atualizar a lista agora.",
    );
  });

  it("calls onRetry when the button is pressed", async () => {
    const onRetry = vi.fn();
    render(<StaleNotice onRetry={onRetry} />);

    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<StaleNotice onRetry={vi.fn()} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
