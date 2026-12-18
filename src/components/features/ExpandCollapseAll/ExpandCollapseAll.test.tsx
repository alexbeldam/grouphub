import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ExpandCollapseAll } from "@/components/features/ExpandCollapseAll/ExpandCollapseAll";
import "@/i18n";

describe("ExpandCollapseAll", () => {
  it("offers to expand while something is collapsed", () => {
    render(<ExpandCollapseAll visibleCount={3} allOpen={false} onToggle={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Expandir tudo" })).toBeInTheDocument();
  });

  it("offers to collapse once everything is open", () => {
    render(<ExpandCollapseAll visibleCount={3} allOpen onToggle={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Recolher tudo" })).toBeInTheDocument();
  });

  it("calls onToggle once per activation", async () => {
    const onToggle = vi.fn();
    render(<ExpandCollapseAll visibleCount={3} allOpen={false} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole("button"));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("renders nothing when no category is visible", () => {
    const { container } = render(
      <ExpandCollapseAll visibleCount={0} allOpen={false} onToggle={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
