import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { DirectorySkeleton } from "@/components/features/DirectorySkeleton/DirectorySkeleton";
import "@/i18n";

describe("DirectorySkeleton", () => {
  it("is a busy region with an accessible loading label", () => {
    render(<DirectorySkeleton />);

    const region = screen.getByRole("status", { name: "Carregando grupos..." });

    expect(region).toHaveAttribute("aria-busy", "true");
  });

  it("renders placeholder category containers with placeholder rows", () => {
    const { container } = render(<DirectorySkeleton />);

    expect(container.querySelectorAll("[data-skeleton-category]").length).toBeGreaterThan(1);
    expect(container.querySelectorAll("[data-slot='skeleton']").length).toBeGreaterThan(4);
  });

  it("exposes no interactive controls", () => {
    render(<DirectorySkeleton />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<DirectorySkeleton />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
