import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GroupCard } from "@/components/features/GroupCard/GroupCard";
import { makeGroup } from "@/utils/testFactories";
import "@/i18n";

const NOW = new Date("2026-06-10T12:00:00.000Z");

function renderCard(overrides: Parameters<typeof makeGroup>[0] = {}, onSelect = vi.fn()) {
  const group = makeGroup(overrides);
  const view = render(
    <ul>
      <GroupCard group={group} now={NOW} onSelect={onSelect} />
    </ul>,
  );
  return { group, onSelect, ...view };
}

describe("GroupCard", () => {
  it("renders the title, description and status badge as one button", () => {
    renderCard({ name: "Cálculo 1", description: "Dúvidas da disciplina" });

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Cálculo 1");
    expect(button).toHaveTextContent("Dúvidas da disciplina");
    expect(button).toHaveTextContent("Ativo");
  });

  it.each([
    ["active", "Ativo"],
    ["full", "Lotado"],
    ["link_broken", "Link quebrado"],
  ] as const)("shows the %s status as text", (status, label) => {
    renderCard({ status });

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("truncates the description to a single line", () => {
    renderCard({ description: "texto ".repeat(80) });

    expect(screen.getByText(/texto/)).toHaveClass("truncate");
  });

  it("renders no description line when it is null", () => {
    const { container } = renderCard({ description: null });

    expect(container.querySelector(".truncate")).toBeNull();
  });

  it("shows the Channel chip only for channels", () => {
    const { unmount } = renderCard({ kind: "channel" });
    expect(screen.getByText("Canal")).toBeInTheDocument();
    unmount();

    renderCard({ kind: "group" });
    expect(screen.queryByText("Canal")).not.toBeInTheDocument();
  });

  it("shows the screen reader only Nosso label for official listings only", () => {
    const { unmount } = renderCard({ is_official: true });
    expect(screen.getByText("Nosso")).toHaveClass("sr-only");
    unmount();

    renderCard({ is_official: false });
    expect(screen.queryByText("Nosso")).not.toBeInTheDocument();
  });

  it("shows the New chip within seven days of listing", () => {
    renderCard({ listed_at: "2026-06-03T12:00:00.000Z" });

    expect(screen.getByText("Novo")).toBeInTheDocument();
  });

  it("hides the New chip after seven days", () => {
    renderCard({ listed_at: "2026-06-03T11:59:59.000Z" });

    expect(screen.queryByText("Novo")).not.toBeInTheDocument();
  });

  it("hides the New chip when the listing is not active", () => {
    renderCard({ status: "full", listed_at: "2026-06-09T12:00:00.000Z" });

    expect(screen.queryByText("Novo")).not.toBeInTheDocument();
  });

  it("does not expose invite data", () => {
    const { container } = renderCard();

    expect(container.querySelector("a")).toBeNull();
    expect(container.innerHTML).not.toMatch(/invite|chat\.whatsapp\.com|whatsapp\.com\/channel/i);
  });

  it("calls onSelect once with the group on click", async () => {
    const { group, onSelect } = renderCard();

    await userEvent.click(screen.getByRole("button"));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(group);
  });

  it.each(["{Enter}", " "])("calls onSelect once for keyboard activation %j", async (key) => {
    const { onSelect } = renderCard();

    screen.getByRole("button").focus();
    await userEvent.keyboard(key);

    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe("GroupCard focus ring", () => {
  it("keeps the focus ring visible", () => {
    renderCard();

    expect(screen.getByRole("button")).toHaveClass("focus-visible:outline-2");
    expect(screen.getByRole("button")).not.toHaveClass("outline-none");
    expect(screen.getByRole("button")).not.toHaveClass("outline-hidden");
  });
});
