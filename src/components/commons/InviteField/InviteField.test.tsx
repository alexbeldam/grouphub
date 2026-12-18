import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { InviteField } from "@/components/commons/InviteField/InviteField";
import type { ListingKind } from "../../../../supabase/functions/_shared/domain.ts";
import "@/i18n";

const GROUP_CODE = "AbCdEfGhIjKlMnOpQrStUv";
const CHANNEL_CODE = "0029VaAbCdEfGhIjKlMnOp";

interface HarnessProps {
  initialKind?: ListingKind;
  onKind?: (kind: ListingKind) => void;
  disabled?: boolean;
}

function Harness({ initialKind = "group", onKind, disabled }: HarnessProps) {
  const [kind, setKind] = useState<ListingKind>(initialKind);
  const [value, setValue] = useState("");
  return (
    <>
      <InviteField
        id='invite'
        kind={kind}
        value={value}
        disabled={disabled}
        onChange={setValue}
        onKindChange={(next) => {
          setKind(next);
          onKind?.(next);
        }}
      />
      <output data-testid='kind'>{kind}</output>
    </>
  );
}

const field = () => screen.getByRole("textbox", { name: "Link ou código de convite" });

describe("InviteField", () => {
  it("shows the label and the hint", () => {
    render(<Harness />);

    expect(field()).toHaveAccessibleDescription(/Cole o link completo ou só o código\./);
  });

  it("accepts a bare group code without an error", async () => {
    render(<Harness />);

    await userEvent.type(field(), GROUP_CODE);
    await userEvent.tab();

    expect(field()).toHaveAttribute("aria-invalid", "false");
  });

  it("accepts a full group link", async () => {
    render(<Harness />);

    await userEvent.type(field(), `https://chat.whatsapp.com/${GROUP_CODE}`);
    await userEvent.tab();

    expect(field()).toHaveAttribute("aria-invalid", "false");
  });

  it("accepts a full channel link when the kind is channel", async () => {
    render(<Harness initialKind='channel' />);

    await userEvent.type(field(), `https://whatsapp.com/channel/${CHANNEL_CODE}`);
    await userEvent.tab();

    expect(field()).toHaveAttribute("aria-invalid", "false");
  });

  it("switches the kind and keeps the value when a link of the other kind is pasted", async () => {
    const onKind = vi.fn();
    render(<Harness onKind={onKind} />);
    const link = `https://whatsapp.com/channel/${CHANNEL_CODE}`;

    await userEvent.click(field());
    await userEvent.paste(link);
    await userEvent.tab();

    expect(onKind).toHaveBeenCalledWith("channel");
    expect(screen.getByTestId("kind")).toHaveTextContent("channel");
    expect(field()).toHaveValue(link);
    expect(field()).toHaveAttribute("aria-invalid", "false");
  });

  it("does not switch the kind for a bare code", async () => {
    const onKind = vi.fn();
    render(<Harness onKind={onKind} />);

    await userEvent.type(field(), CHANNEL_CODE);

    expect(onKind).not.toHaveBeenCalled();
  });

  it("rejects garbage with the group message", async () => {
    render(<Harness />);

    await userEvent.type(field(), "isto não é um convite");
    await userEvent.tab();

    expect(screen.getByText("Esse não é um convite de grupo do WhatsApp.")).toBeInTheDocument();
    expect(field()).toHaveAttribute("aria-invalid", "true");
  });

  it("rejects garbage with the channel message for channels", async () => {
    render(<Harness initialKind='channel' />);

    await userEvent.type(field(), "https://example.com/abc");
    await userEvent.tab();

    expect(screen.getByText("Esse não é um convite de canal do WhatsApp.")).toBeInTheDocument();
  });

  it("stays quiet while empty", async () => {
    render(<Harness />);

    await userEvent.click(field());
    await userEvent.tab();

    expect(field()).toHaveAttribute("aria-invalid", "false");
  });

  it("is disabled with the form", () => {
    render(<Harness disabled />);

    expect(field()).toBeDisabled();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Harness />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
