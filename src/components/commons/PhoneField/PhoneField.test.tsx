import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PhoneField } from "@/components/commons/PhoneField/PhoneField";
import "@/i18n";

interface HarnessProps {
  onValue?: (value: string) => void;
  disabled?: boolean;
  optional?: boolean;
  initial?: string;
}

function Harness({ onValue, disabled, optional, initial = "" }: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <PhoneField
      id='phone'
      value={value}
      optional={optional}
      disabled={disabled}
      onChange={(next) => {
        setValue(next);
        onValue?.(next);
      }}
    />
  );
}

describe("PhoneField", () => {
  it("preselects Brazil and yields E.164 from a national number", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    await userEvent.type(screen.getByRole("textbox", { name: /Seu WhatsApp/ }), "31999999999");

    expect(screen.getByRole("button", { name: "País: Brasil +55" })).toBeInTheDocument();
    expect(onValue).toHaveBeenLastCalledWith("+5531999999999");
  });

  it("formats the number as it is typed", async () => {
    render(<Harness />);

    const input = screen.getByRole("textbox", { name: /Seu WhatsApp/ });
    await userEvent.type(input, "31999999999");

    expect(input).toHaveValue("(31) 99999-9999");
  });

  it("shows the invalid message for an incomplete number after blur", async () => {
    render(<Harness />);

    await userEvent.type(screen.getByRole("textbox", { name: /Seu WhatsApp/ }), "3199");
    await userEvent.tab();

    expect(screen.getByText("Digite um número de WhatsApp completo e válido.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Seu WhatsApp/ })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("switches the dial code when another country is chosen", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    await userEvent.click(screen.getByRole("button", { name: "País: Brasil +55" }));
    await userEvent.type(screen.getByPlaceholderText("Buscar país"), "Portugal");
    await userEvent.click(screen.getByRole("option", { name: /Portugal/ }));
    await userEvent.type(screen.getByRole("textbox", { name: /Seu WhatsApp/ }), "912345678");

    expect(screen.getByRole("button", { name: "País: Portugal +351" })).toBeInTheDocument();
    expect(onValue).toHaveBeenLastCalledWith("+351912345678");
  });

  it("yields an empty value when the number is cleared", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    const input = screen.getByRole("textbox", { name: /Seu WhatsApp/ });
    await userEvent.type(input, "31");
    await userEvent.clear(input);

    expect(onValue).toHaveBeenLastCalledWith("");
  });

  it("blocks typing and the country picker while disabled", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} disabled />);

    await userEvent.type(screen.getByRole("textbox", { name: /Seu WhatsApp/ }), "31");

    expect(screen.getByRole("textbox", { name: /Seu WhatsApp/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "País: Brasil +55" })).toBeDisabled();
    expect(onValue).not.toHaveBeenCalled();
  });

  it("uses the optional label for the optional variant", () => {
    render(<Harness optional />);

    expect(screen.getByRole("textbox", { name: "Seu WhatsApp (opcional)" })).toBeInTheDocument();
  });

  it("states who can see the number and opens the privacy text from Privacidade", async () => {
    render(<PhoneField id='p' value='' onChange={vi.fn()} />);

    expect(screen.getByText(/Só visível para admins do UFMGrupos/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Privacidade" }));

    expect(screen.getByText(/versão embaralhada \(hash\) do seu IP/)).toBeInTheDocument();
  });

  it("shows an error passed by the form", () => {
    render(<PhoneField id='p' value='' onChange={vi.fn()} error='Obrigatório' />);

    expect(screen.getByText("Obrigatório")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Harness />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
