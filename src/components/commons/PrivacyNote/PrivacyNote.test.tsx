import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrivacyNote } from "@/components/commons/PrivacyNote/PrivacyNote";
import ptBR from "@/locales/pt-BR.json";
import { expectRingOnVisibleShape } from "@/test/focusRing";
import "@/i18n";

describe("PrivacyNote", () => {
  it("hides the privacy text until the trigger is pressed", async () => {
    render(<PrivacyNote />);

    expect(screen.queryByText(ptBR.about.privacyBody)).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: "Privacidade" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(trigger);

    expect(screen.getByText(ptBR.about.privacyBody)).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    render(<PrivacyNote />);
    const trigger = screen.getByRole("button", { name: "Privacidade" });
    await userEvent.click(trigger);

    await userEvent.keyboard("{Escape}");

    expect(screen.queryByText(ptBR.about.privacyBody)).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("keeps a 44px touch target", () => {
    render(<PrivacyNote />);

    expect(screen.getByRole("button", { name: "Privacidade" })).toHaveClass("min-h-11");
  });

  it("draws the focus ring around the label, not the 44px box", () => {
    render(<PrivacyNote />);

    expectRingOnVisibleShape(screen.getByRole("button", { name: "Privacidade" }));
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<PrivacyNote />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
