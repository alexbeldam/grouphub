import { vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { SuggestDialog } from "@/components/features/SuggestDialog/SuggestDialog";
import { SuggestProvider } from "@/components/features/SuggestProvider/SuggestProvider";
import { useSuggest } from "@/hooks/suggest";

export type User = ReturnType<typeof userEvent.setup>;

export const VALID_PHONE_DIGITS = "31999999999";
export const GROUP_CODE = "AbCdEfGhIjKlMnOpQrStUv";
export const CHANNEL_CODE = "0029VaAbCdEfGhIjKlMnOp_-";

export function stubWideViewport() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

function Opener() {
  const { openSuggest } = useSuggest();

  return (
    <button type='button' onClick={openSuggest}>
      opener
    </button>
  );
}

export function renderSuggest() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={client}>
      <SuggestProvider>
        <Opener />
        <SuggestDialog />
      </SuggestProvider>
    </QueryClientProvider>,
  );
}

export async function pasteInto(user: User, element: HTMLElement, text: string) {
  await user.click(element);
  await user.paste(text);
}

export async function openStep(user: User, card: RegExp): Promise<HTMLElement> {
  await user.click(screen.getByRole("button", { name: "opener" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: card }));
  return dialog;
}

export async function chooseCategory(user: User, dialog: HTMLElement, name: string) {
  await user.click(within(dialog).getByRole("combobox", { name: "Categoria" }));
  await user.click(await screen.findByRole("option", { name }));
}

export async function createCategory(user: User, dialog: HTMLElement, name: string) {
  await user.click(within(dialog).getByRole("combobox", { name: "Categoria" }));
  await pasteInto(user, await screen.findByPlaceholderText("Buscar categoria"), name);
  await user.click(await screen.findByRole("option", { name: new RegExp(`Criar categoria`) }));
}

export async function typePhone(user: User, dialog: HTMLElement, digits = VALID_PHONE_DIGITS) {
  await pasteInto(user, within(dialog).getByRole("textbox", { name: /Seu WhatsApp/ }), digits);
}
