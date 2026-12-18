import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { CountedField } from "@/components/commons/CountedField/CountedField";
import "@/i18n";

describe("CountedField", () => {
  it("labels a single-line input and shows the counter", () => {
    render(<CountedField id='n' label='Nome' max={100} count={12} />);

    expect(screen.getByRole("textbox", { name: "Nome" })).toBeInstanceOf(HTMLInputElement);
    expect(screen.getByText("12/100")).toBeInTheDocument();
  });

  it("renders a textarea when multiline", () => {
    render(<CountedField id='d' label='Descrição' max={300} count={0} multiline />);

    expect(screen.getByRole("textbox", { name: "Descrição" })).toBeInstanceOf(HTMLTextAreaElement);
  });

  it("marks the counter as over the limit", () => {
    render(<CountedField id='n' label='Nome' max={100} count={101} />);

    expect(screen.getByText("101/100")).toHaveClass("text-status-danger");
  });

  it("shows the error and links it to the control", () => {
    render(
      <CountedField id='n' label='Nome' max={100} count={1} error='Use de 3 a 100 caracteres.' />,
    );

    const input = screen.getByRole("textbox", { name: "Nome" });
    expect(screen.getByText("Use de 3 a 100 caracteres.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use de 3 a 100 caracteres.");
  });

  it("passes the remaining props to the control", () => {
    render(
      <CountedField id='n' label='Nome' max={100} count={0} disabled placeholder='Nome do grupo' />,
    );

    expect(screen.getByRole("textbox", { name: "Nome" })).toBeDisabled();
    expect(screen.getByPlaceholderText("Nome do grupo")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<CountedField id='n' label='Nome' max={100} count={0} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
