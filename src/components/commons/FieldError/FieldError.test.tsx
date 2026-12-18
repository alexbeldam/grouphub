import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import "@/i18n";

describe("FieldError", () => {
  it("renders the message inside a polite live region with the given id", () => {
    render(<FieldError id='name-error' message='Digite um nome.' />);

    const message = screen.getByText("Digite um nome.");
    const region = message.closest("[aria-live]");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("id", "name-error");
  });

  it("keeps the live region mounted but empty without a message", () => {
    const { container } = render(<FieldError id='name-error' message={undefined} />);

    const region = container.querySelector("#name-error");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toBeEmptyDOMElement();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<FieldError id='e' message='Erro' />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
