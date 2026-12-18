import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { EmptyDirectory } from "@/components/features/EmptyDirectory/EmptyDirectory";
import "@/i18n";

describe("EmptyDirectory", () => {
  it("says there are no listings yet and offers no action", () => {
    render(<EmptyDirectory />);

    expect(
      screen.getByRole("heading", { name: "Ainda não há grupos por aqui" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Os primeiros grupos e canais serão listados em breve. Volte mais tarde."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<EmptyDirectory />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
