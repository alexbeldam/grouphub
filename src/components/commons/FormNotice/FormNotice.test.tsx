import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import "@/i18n";

describe("FormNotice", () => {
  it("announces a danger notice as an alert", () => {
    render(<FormNotice variant='danger'>Este grupo já está na lista.</FormNotice>);

    expect(screen.getByRole("alert")).toHaveTextContent("Este grupo já está na lista.");
  });

  it("renders a neutral notice as a note", () => {
    render(<FormNotice variant='neutral'>Só admins enviam.</FormNotice>);

    expect(screen.getByRole("note")).toHaveTextContent("Só admins enviam.");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<FormNotice variant='danger'>Erro</FormNotice>);

    expect(await axe(container)).toHaveNoViolations();
  });
});
