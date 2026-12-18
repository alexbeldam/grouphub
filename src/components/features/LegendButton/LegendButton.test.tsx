import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LegendButton } from "@/components/features/LegendButton/LegendButton";
import ptBR from "@/locales/pt-BR.json";
import "@/i18n";

function stubViewport(isWide: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: isWide,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

beforeEach(() => stubViewport(true));
afterEach(() => vi.unstubAllGlobals());

const openLegend = async () => {
  const user = userEvent.setup();
  render(<LegendButton />);
  const trigger = screen.getByRole("button", { name: ptBR.tips.legend });
  await user.click(trigger);
  return { user, trigger };
};

describe("LegendButton", () => {
  it("is a 44px button that opens nothing until pressed", () => {
    render(<LegendButton />);

    const trigger = screen.getByRole("button", { name: ptBR.tips.legend });

    expect(trigger).toHaveClass("size-11");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["Dialog", true],
    ["Drawer", false],
  ])("lists every status, both ownership terms and the channel in a %s", async (_name, isWide) => {
    stubViewport(isWide);
    await openLegend();

    const legend = within(screen.getByRole("dialog", { name: ptBR.tips.legend }));
    const terms = [
      [ptBR.status.active, ptBR.tips.status.active],
      [ptBR.status.full, ptBR.tips.status.full],
      [ptBR.status.link_broken, ptBR.tips.status.link_broken],
      [ptBR.badge.official, ptBR.tips.ownership.official],
      [ptBR.badge.thirdParty, ptBR.tips.ownership.thirdParty],
      [ptBR.chip.channel, ptBR.tips.channel],
    ] as const;

    for (const [term, definition] of terms) {
      expect(legend.getByText(term)).toBeVisible();
      expect(legend.getByText(definition)).toBeVisible();
    }
  });

  it("closes with the close button and returns focus to the trigger", async () => {
    const { user, trigger } = await openLegend();

    await user.click(screen.getByRole("button", { name: ptBR.tips.close }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on Escape", async () => {
    const { user } = await openLegend();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
