import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { CategoryCombobox } from "@/components/commons/CategoryCombobox/CategoryCombobox";
import type { CategoryChoice } from "@/types/domain";
import "@/i18n";

const CATEGORIES = [
  { id: "c1", name: "Cálculo 1" },
  { id: "c2", name: "Física" },
];

function Harness({
  onValue,
  disabled,
}: {
  onValue?: (choice: CategoryChoice | null) => void;
  disabled?: boolean;
}) {
  const [choice, setChoice] = useState<CategoryChoice | null>(null);
  return (
    <CategoryCombobox
      id='category'
      categories={CATEGORIES}
      value={choice}
      disabled={disabled}
      onChange={(next) => {
        setChoice(next);
        onValue?.(next);
      }}
    />
  );
}

const trigger = () => screen.getByRole("combobox", { name: "Categoria" });

describe("CategoryCombobox", () => {
  it("shows the placeholder while nothing is chosen", () => {
    render(<Harness />);

    expect(trigger()).toHaveTextContent("Escolher ou criar categoria");
  });

  it("picks an existing category by id", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole("option", { name: "Física" }));

    expect(onValue).toHaveBeenCalledWith({ kind: "existing", categoryId: "c2" });
    expect(trigger()).toHaveTextContent("Física");
  });

  it("proposes a new category when the text matches nothing", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    await userEvent.click(trigger());
    await userEvent.type(screen.getByPlaceholderText("Buscar categoria"), "Química");
    await userEvent.click(screen.getByRole("option", { name: 'Criar categoria "Química"' }));

    expect(onValue).toHaveBeenCalledWith({ kind: "new", name: "Química" });
    expect(trigger()).toHaveTextContent("Química");
  });

  it("resolves a near duplicate to the existing category instead of offering to create it", async () => {
    render(<Harness />);

    await userEvent.click(trigger());
    await userEvent.type(screen.getByPlaceholderText("Buscar categoria"), "calculo 1");

    expect(screen.getByRole("option", { name: "Cálculo 1" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Criar categoria/ })).not.toBeInTheDocument();
  });

  it("filters the options ignoring accents and case", async () => {
    render(<Harness />);

    await userEvent.click(trigger());
    await userEvent.type(screen.getByPlaceholderText("Buscar categoria"), "FISI");

    expect(screen.getByRole("option", { name: "Física" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Cálculo 1" })).not.toBeInTheDocument();
  });

  it("does not offer to create a name shorter than two characters", async () => {
    render(<Harness />);

    await userEvent.click(trigger());
    await userEvent.type(screen.getByPlaceholderText("Buscar categoria"), "x");

    expect(screen.queryByRole("option", { name: /Criar categoria/ })).not.toBeInTheDocument();
  });

  it("is disabled with the form", () => {
    render(<Harness disabled />);

    expect(trigger()).toBeDisabled();
  });

  it("shows an error from the form", () => {
    render(
      <CategoryCombobox
        id='c'
        categories={CATEGORIES}
        value={null}
        onChange={vi.fn()}
        error='Escolha uma categoria.'
      />,
    );

    expect(screen.getByText("Escolha uma categoria.")).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("aria-invalid", "true");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Harness />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
