import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ConsentField } from "@/components/commons/ConsentField/ConsentField";
import type { ContactPair } from "@/utils/formRules";
import "@/i18n";

const CONSENT_LABEL = /Concordo em ser contatado\(a\) pela equipe do UFMGrupos/;

interface HarnessProps {
  onValue?: (pair: ContactPair) => void;
  required?: boolean;
  disabled?: boolean;
  initial?: ContactPair;
}

function Harness({
  onValue,
  required = false,
  disabled,
  initial = { contactWhatsapp: "", isContactConsented: false },
}: HarnessProps) {
  const [pair, setPair] = useState(initial);
  return (
    <ConsentField
      id='contact'
      value={pair}
      required={required}
      disabled={disabled}
      onChange={(next) => {
        setPair(next);
        onValue?.(next);
      }}
    />
  );
}

describe("ConsentField", () => {
  it("hides the consent checkbox while the number is empty", () => {
    render(<Harness />);

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("shows the checkbox once a number is typed", async () => {
    render(<Harness />);

    await userEvent.type(screen.getByRole("textbox"), "3");

    expect(screen.getByRole("checkbox", { name: CONSENT_LABEL })).not.toBeChecked();
  });

  it("announces the appearing checkbox through a polite live region", async () => {
    render(<Harness />);

    await userEvent.type(screen.getByRole("textbox"), "3");

    const region = screen.getByRole("checkbox", { name: CONSENT_LABEL }).closest("[aria-live]");
    expect(region).toHaveAttribute("aria-live", "polite");
  });

  it("reports phone and consent as one pair", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    await userEvent.type(screen.getByRole("textbox"), "31999999999");
    await userEvent.click(screen.getByRole("checkbox", { name: CONSENT_LABEL }));

    expect(onValue).toHaveBeenLastCalledWith({
      contactWhatsapp: "+5531999999999",
      isContactConsented: true,
    });
  });

  it("unchecks and hides the checkbox when the number is cleared", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    const input = screen.getByRole("textbox");
    await userEvent.type(input, "31999999999");
    await userEvent.click(screen.getByRole("checkbox", { name: CONSENT_LABEL }));
    await userEvent.clear(input);

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(onValue).toHaveBeenLastCalledWith({ contactWhatsapp: "", isContactConsented: false });
  });

  it("marks the checkbox required while it is visible", async () => {
    render(<Harness />);

    await userEvent.type(screen.getByRole("textbox"), "3");

    expect(screen.getByRole("checkbox", { name: CONSENT_LABEL })).toBeRequired();
  });

  it("shows the consent error passed through error", () => {
    render(
      <ConsentField
        id='c'
        value={{ contactWhatsapp: "+5531999999999", isContactConsented: false }}
        onChange={vi.fn()}
        consentError='Marque o consentimento para enviar o número.'
      />,
    );

    expect(screen.getByText("Marque o consentimento para enviar o número.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: CONSENT_LABEL })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("disables the checkbox with the field", () => {
    render(
      <Harness
        disabled
        initial={{ contactWhatsapp: "+5531999999999", isContactConsented: false }}
      />,
    );

    expect(screen.getByRole("checkbox", { name: CONSENT_LABEL })).toBeDisabled();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Harness initial={{ contactWhatsapp: "+5531999999999", isContactConsented: false }} />,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
