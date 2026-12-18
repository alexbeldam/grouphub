import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResponsiveModal } from "@/components/features/ResponsiveModal/ResponsiveModal";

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

afterEach(() => {
  vi.unstubAllGlobals();
});

function Harness() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type='button' onClick={() => setOpen(true)}>
        opener
      </button>
      <ResponsiveModal open={open} onOpenChange={setOpen}>
        {({ Title, Description, Close }) => (
          <div>
            <Title>Modal title</Title>
            <Description>Modal description</Description>
            <Close>close it</Close>
          </div>
        )}
      </ResponsiveModal>
    </>
  );
}

describe("ResponsiveModal", () => {
  it("renders a centered dialog from 640px", async () => {
    stubViewport(true);
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "opener" }));

    const dialog = screen.getByRole("dialog", { name: "Modal title" });
    expect(dialog).toHaveAttribute("data-slot", "dialog-content");
  });

  it("renders a bottom drawer below 640px", async () => {
    stubViewport(false);
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "opener" }));

    const dialog = screen.getByRole("dialog", { name: "Modal title" });
    expect(dialog).toHaveAttribute("data-slot", "drawer-content");
  });

  it.each([true, false])("restores focus to the opener on Escape (wide: %s)", async (isWide) => {
    stubViewport(isWide);
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "opener" });

    await user.click(opener);
    await user.keyboard("{Escape}");

    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("closes through the Close part", async () => {
    stubViewport(true);
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "opener" }));
    await user.click(screen.getByRole("button", { name: "close it" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
