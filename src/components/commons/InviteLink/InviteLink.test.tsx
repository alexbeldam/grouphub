import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InviteLink } from "@/components/commons/InviteLink/InviteLink";
import { expectRingOnVisibleShape } from "@/test/focusRing";
import "@/i18n";

describe("InviteLink", () => {
  it("opens the invite in a new tab with a 44px target", () => {
    render(<InviteLink kind='group' code='abcdefghijklmnopqrstuv' />);

    const link = screen.getByRole("link");

    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("min-h-11");
  });

  it("draws the focus ring around the code chip, not the 44px box", () => {
    render(<InviteLink kind='group' code='abcdefghijklmnopqrstuv' />);

    expectRingOnVisibleShape(screen.getByRole("link"));
  });
});
