import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { KindToggle } from "@/components/commons/KindToggle/KindToggle";
import type { ListingKind } from "../../../../supabase/functions/_shared/domain.ts";
import "@/i18n";

interface HarnessProps {
  initial?: ListingKind;
  disabled?: boolean;
  onValue?: (kind: ListingKind) => void;
}

function Harness({ initial = "group", disabled, onValue }: HarnessProps) {
  const [kind, setKind] = useState(initial);
  return (
    <KindToggle
      value={kind}
      disabled={disabled}
      onChange={(next) => {
        setKind(next);
        onValue?.(next);
      }}
    />
  );
}

describe("KindToggle", () => {
  it("is a radiogroup named Tipo with Grupo selected by default", () => {
    render(<Harness />);

    const group = screen.getByRole("radiogroup", { name: "Tipo" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Grupo" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Canal" })).not.toBeChecked();
  });

  it("selects Canal on click", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    await userEvent.click(screen.getByRole("radio", { name: "Canal" }));

    expect(onValue).toHaveBeenCalledWith("channel");
    expect(screen.getByRole("radio", { name: "Canal" })).toBeChecked();
  });

  it("moves between the options with the arrow keys", async () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);

    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "Grupo" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight>}");

    await waitFor(() => expect(onValue).toHaveBeenLastCalledWith("channel"));
    expect(screen.getByRole("radio", { name: "Canal" })).toHaveFocus();
    await userEvent.keyboard("{/ArrowRight}");
  });

  it("reflects an external change of the value", () => {
    render(<Harness initial='channel' />);

    expect(screen.getByRole("radio", { name: "Canal" })).toBeChecked();
  });

  it("disables both options", () => {
    render(<Harness disabled />);

    expect(screen.getByRole("radio", { name: "Grupo" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Canal" })).toBeDisabled();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Harness />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
