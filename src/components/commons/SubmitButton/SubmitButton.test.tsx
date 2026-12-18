import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SubmitButton } from "@/components/commons/SubmitButton/SubmitButton";
import "@/i18n";

describe("SubmitButton", () => {
  it("shows its label and submits when idle", async () => {
    const onClick = vi.fn();
    render(
      <SubmitButton pending={false} onClick={onClick}>
        Enviar para análise
      </SubmitButton>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Enviar para análise" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is disabled, busy and labelled Enviando… while pending", async () => {
    const onClick = vi.fn();
    render(
      <SubmitButton pending onClick={onClick}>
        Enviar para análise
      </SubmitButton>,
    );

    const button = screen.getByRole("button", { name: "Enviando…" });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("is re-enabled once pending ends", () => {
    const { rerender } = render(<SubmitButton pending>Enviar</SubmitButton>);
    rerender(<SubmitButton pending={false}>Enviar</SubmitButton>);

    expect(screen.getByRole("button", { name: "Enviar" })).toBeEnabled();
  });
});
