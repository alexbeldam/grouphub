import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ThankYou } from "@/components/commons/ThankYou/ThankYou";
import "@/i18n";

describe("ThankYou", () => {
  it("shows the given title and body", () => {
    render(
      <ThankYou title='Recebemos o seu pedido' body='Uma pessoa vai analisar.' onClose={vi.fn()} />,
    );

    expect(screen.getByRole("heading", { name: "Recebemos o seu pedido" })).toBeInTheDocument();
    expect(screen.getByText("Uma pessoa vai analisar.")).toBeInTheDocument();
  });

  it("closes through the Fechar button", async () => {
    const onClose = vi.fn();
    render(<ThankYou title='T' body='B' onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<ThankYou title='T' body='B' onClose={vi.fn()} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
