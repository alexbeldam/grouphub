import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RulesCallout } from "@/components/commons/RulesCallout/RulesCallout";
import "@/i18n";

describe("RulesCallout", () => {
  it("shows two rows by default and the help row when asked", () => {
    const { rerender } = render(<RulesCallout />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    rerender(<RulesCallout showHelpRow />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("keeps every check icon the same size when rows wrap", () => {
    const { container } = render(<RulesCallout showHelpRow />);

    const icons = container.querySelectorAll("svg");

    expect(icons).toHaveLength(3);
    icons.forEach((icon) => expect(icon).toHaveClass("shrink-0"));
  });
});
