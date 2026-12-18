import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InfoTip } from "@/components/commons/InfoTip/InfoTip";
import { expectRingOnVisibleShape } from "@/test/focusRing";
import "@/i18n";

const DEFINITION = "Aberto para entrar.";

function renderTip() {
  render(
    <div>
      <InfoTip term='Ativo'>{DEFINITION}</InfoTip>
      <button type='button'>outside</button>
    </div>,
  );

  return screen.getByRole("button", { name: "O que significa Ativo" });
}

describe("InfoTip", () => {
  it("is closed by default and named after the term", () => {
    const trigger = renderTip();

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(DEFINITION)).not.toBeInTheDocument();
  });

  it("opens on click", async () => {
    const user = userEvent.setup();
    const trigger = renderTip();

    await user.click(trigger);

    expect(screen.getByText(DEFINITION)).toBeVisible();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("opens on Enter", async () => {
    const user = userEvent.setup();
    const trigger = renderTip();

    trigger.focus();
    await user.keyboard("{Enter}");

    expect(screen.getByText(DEFINITION)).toBeVisible();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const trigger = renderTip();

    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(screen.queryByText(DEFINITION)).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on an outside click", async () => {
    const user = userEvent.setup();
    const trigger = renderTip();

    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "outside" }));

    expect(screen.queryByText(DEFINITION)).not.toBeInTheDocument();
  });

  it("keeps a 44px target and draws the focus ring on the visible icon disc", () => {
    const trigger = renderTip();

    expect(trigger).toHaveClass("size-11");
    expectRingOnVisibleShape(trigger);
  });

  it("does not open on hover", async () => {
    const user = userEvent.setup();
    const trigger = renderTip();

    await user.hover(trigger);

    expect(screen.queryByText(DEFINITION)).not.toBeInTheDocument();
  });
});
