import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useImperativeHandle, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SubmitResult } from "@/services/edgeFunction";
import ptBR from "@/locales/pt-BR.json";
import {
  CHANNEL_CODE,
  chooseCategory,
  createCategory,
  GROUP_CODE,
  openStep,
  pasteInto,
  renderSuggest,
  stubWideViewport,
  typePhone,
  VALID_PHONE_DIGITS,
  type User,
} from "@/test/suggestHarness";
import { makeCategory, makeGroup } from "@/utils/testFactories";
import "@/i18n";

const mocks = vi.hoisted(() => ({
  submitExistingGroup: vi.fn(),
  getToken: vi.fn(),
  fetchGroups: vi.fn(),
}));

vi.mock("@/services/suggestion", () => ({
  submitExistingGroup: mocks.submitExistingGroup,
  submitGroupIdea: vi.fn(),
}));

vi.mock("@/services/groups", () => ({
  GROUPS_QUERY_KEY: ["groups"],
  fetchGroups: mocks.fetchGroups,
}));

vi.mock("@/components/features/Turnstile/Turnstile", () => ({
  Turnstile: ({ ref }: { ref: Ref<{ getToken: () => Promise<string> }> }) => {
    useImperativeHandle(ref, () => ({ getToken: mocks.getToken }));
    return null;
  },
}));

const education = makeCategory({ id: "edu", name: "Educação", sort_order: 1 });
const PHONE_E164 = `+55${VALID_PHONE_DIGITS}`;
const ADMIN_CARD = /Sou admin de um grupo ou canal/;

const consoleSpies = () =>
  (["log", "info", "warn", "error", "debug"] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation(() => undefined),
  );

beforeEach(() => {
  stubWideViewport();
  mocks.fetchGroups.mockResolvedValue([
    makeGroup({ id: "g1", categories: education, category_id: "edu" }),
  ]);
  mocks.getToken.mockResolvedValue("token-1");
  mocks.submitExistingGroup.mockResolvedValue({ ok: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});

function fieldIn(dialog: HTMLElement, name: string | RegExp) {
  return within(dialog).getByRole("textbox", { name });
}

const nameField = (dialog: HTMLElement) => fieldIn(dialog, /^Nome/);
const inviteField = (dialog: HTMLElement) => fieldIn(dialog, "Link ou código de convite");
const phoneField = (dialog: HTMLElement) => fieldIn(dialog, /Seu WhatsApp/);
const categoryField = (dialog: HTMLElement) =>
  within(dialog).getByRole("combobox", { name: "Categoria" });
const consentBox = (dialog: HTMLElement) =>
  within(dialog).getByRole("checkbox", { name: /Concordo em ser contatado/ });
const declarationBox = (dialog: HTMLElement) =>
  within(dialog).getByRole("checkbox", { name: /Declaro que sou administrador/ });

async function fillValid(user: User, dialog: HTMLElement, skipCategory = false) {
  await pasteInto(user, nameField(dialog), "Calouros de Engenharia");
  if (!skipCategory) {
    await chooseCategory(user, dialog, "Educação");
  }
  await pasteInto(user, inviteField(dialog), GROUP_CODE);
  await typePhone(user, dialog);
  await user.click(consentBox(dialog));
  await user.click(declarationBox(dialog));
}

async function submit(user: User, dialog: HTMLElement) {
  await user.click(within(dialog).getByRole("button", { name: "Enviar para análise" }));
}

describe("AdminStep blocked submit", () => {
  it("shows the summary and focuses the name when the form is empty", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);

    await submit(user, dialog);

    expect(within(dialog).getByRole("alert")).toHaveTextContent(ptBR.errors.formSummary);
    await waitFor(() => expect(nameField(dialog)).toHaveFocus());
    expect(mocks.submitExistingGroup).not.toHaveBeenCalled();
    expect(mocks.getToken).not.toHaveBeenCalled();
  });

  it.each([
    [
      "an empty name",
      (user: User, dialog: HTMLElement) => user.clear(nameField(dialog)),
      nameField,
    ],
    [
      "an invalid invite",
      async (user: User, dialog: HTMLElement) => {
        await user.clear(inviteField(dialog));
        await pasteInto(user, inviteField(dialog), "curto");
      },
      inviteField,
    ],
    [
      "an invalid phone",
      async (user: User, dialog: HTMLElement) => {
        await user.clear(phoneField(dialog));
        await pasteInto(user, phoneField(dialog), "319");
      },
      phoneField,
    ],
    [
      "an unchecked declaration",
      (user: User, dialog: HTMLElement) => user.click(declarationBox(dialog)),
      declarationBox,
    ],
    [
      "a phone without consent",
      (user: User, dialog: HTMLElement) => user.click(consentBox(dialog)),
      consentBox,
    ],
  ])("blocks submit with %s and focuses that field", async (_label, breakIt, target) => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog);
    await breakIt(user, dialog);

    await submit(user, dialog);

    expect(mocks.submitExistingGroup).not.toHaveBeenCalled();
    await waitFor(() => expect(target(dialog)).toHaveFocus());
  });

  it("blocks submit with no category and focuses the category field", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog, true);

    await submit(user, dialog);

    expect(mocks.submitExistingGroup).not.toHaveBeenCalled();
    expect(within(dialog).getByText(ptBR.fields.categoryRequired)).toBeInTheDocument();
    await waitFor(() => expect(categoryField(dialog)).toHaveFocus());
  });

  it("disables nothing and keeps typed data after a blocked submit", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await pasteInto(user, nameField(dialog), "Calouros");

    await submit(user, dialog);

    expect(nameField(dialog)).toHaveValue("Calouros");
    expect(within(dialog).getByRole("button", { name: "Enviar para análise" })).toBeEnabled();
  });
});

describe("AdminStep payload", () => {
  it("sends the extracted code, kind, E.164 phone and a chosen category id", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await pasteInto(user, nameField(dialog), "  Calouros de Engenharia ");
    await chooseCategory(user, dialog, "Educação");
    await user.click(inviteField(dialog));
    await user.paste(`https://chat.whatsapp.com/${GROUP_CODE}?mode=r`);
    await typePhone(user, dialog);
    await user.click(consentBox(dialog));
    await user.click(declarationBox(dialog));

    await submit(user, dialog);

    await waitFor(() => expect(mocks.submitExistingGroup).toHaveBeenCalledTimes(1));
    expect(mocks.submitExistingGroup).toHaveBeenCalledWith(
      {
        kind: "group",
        groupName: "Calouros de Engenharia",
        category: { categoryId: "edu" },
        description: null,
        inviteCode: GROUP_CODE,
        contactWhatsapp: PHONE_E164,
      },
      "token-1",
    );
  });

  it("proposes a new category by name and sends a filled description", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await pasteInto(user, nameField(dialog), "Calouros de Engenharia");
    await createCategory(user, dialog, "Atléticas");
    await pasteInto(user, inviteField(dialog), GROUP_CODE);
    await pasteInto(user, fieldIn(dialog, /^Descrição/), "Avisos e eventos da turma.");
    await typePhone(user, dialog);
    await user.click(consentBox(dialog));
    await user.click(declarationBox(dialog));

    await submit(user, dialog);

    await waitFor(() => expect(mocks.submitExistingGroup).toHaveBeenCalledTimes(1));
    expect(mocks.submitExistingGroup.mock.calls[0]?.[0]).toMatchObject({
      category: { suggestedCategoryName: "Atléticas" },
      description: "Avisos e eventos da turma.",
    });
  });
});

describe("AdminStep kind toggle", () => {
  it("switches to Canal on a pasted channel link and keeps the pasted value", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    expect(within(dialog).getByRole("radio", { name: "Grupo" })).toBeChecked();

    await user.click(inviteField(dialog));
    await user.paste(`https://whatsapp.com/channel/${CHANNEL_CODE}`);

    expect(within(dialog).getByRole("radio", { name: "Canal" })).toBeChecked();
    expect(inviteField(dialog)).toHaveValue(`https://whatsapp.com/channel/${CHANNEL_CODE}`);
    expect(within(dialog).queryByText(ptBR.errors.wrongLinkType)).not.toBeInTheDocument();
  });

  it("reads a bare code as the selected kind without switching", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);

    await user.click(inviteField(dialog));
    await user.paste(GROUP_CODE);

    expect(within(dialog).getByRole("radio", { name: "Grupo" })).toBeChecked();
  });

  it("follows the toggle in the declaration wording", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    expect(declarationBox(dialog)).toHaveAccessibleName(ptBR.suggest.admin.declaration_group);

    await user.click(within(dialog).getByRole("radio", { name: "Canal" }));

    expect(declarationBox(dialog)).toHaveAccessibleName(ptBR.suggest.admin.declaration_channel);
  });

  it("sends a channel submission with the channel code", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await user.click(within(dialog).getByRole("radio", { name: "Canal" }));
    await pasteInto(user, nameField(dialog), "Canal da Computação");
    await chooseCategory(user, dialog, "Educação");
    await user.click(inviteField(dialog));
    await user.paste(`https://whatsapp.com/channel/${CHANNEL_CODE}`);
    await typePhone(user, dialog);
    await user.click(consentBox(dialog));
    await user.click(declarationBox(dialog));

    await submit(user, dialog);

    await waitFor(() => expect(mocks.submitExistingGroup).toHaveBeenCalledTimes(1));
    expect(mocks.submitExistingGroup.mock.calls[0]?.[0]).toMatchObject({
      kind: "channel",
      inviteCode: CHANNEL_CODE,
    });
  });
});

describe("AdminStep server results", () => {
  it.each([
    ["ALREADY_LISTED", ptBR.errors.alreadyListed],
    ["ALREADY_SUBMITTED", ptBR.errors.alreadySubmitted],
    ["RATE_LIMITED", ptBR.errors.rateLimited],
    ["TURNSTILE_FAILED", ptBR.errors.turnstileFailed],
    ["INVALID_PAYLOAD", ptBR.errors.invalidPayload],
    ["WRONG_LINK_TYPE", ptBR.errors.wrongLinkType],
    ["NETWORK", ptBR.errors.network],
    ["INTERNAL_ERROR", ptBR.errors.internalError],
    ["UNKNOWN", ptBR.errors.generic],
  ])("shows the specific message for %s and keeps the typed data", async (code, message) => {
    const user = userEvent.setup({ delay: null });
    mocks.submitExistingGroup.mockResolvedValue({ ok: false, code });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog);

    await submit(user, dialog);

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(nameField(dialog)).toHaveValue("Calouros de Engenharia");
    expect(inviteField(dialog)).toHaveValue(GROUP_CODE);
    expect(phoneField(dialog)).toHaveValue("(31) 99999-9999");
    expect(consentBox(dialog)).toBeChecked();
    expect(declarationBox(dialog)).toBeChecked();
    expect(within(dialog).getByRole("button", { name: "Enviar para análise" })).toBeEnabled();
  });

  it("disables the form while in flight and re-enables it after", async () => {
    const user = userEvent.setup({ delay: null });
    let finish: (result: SubmitResult) => void = () => undefined;
    mocks.submitExistingGroup.mockReturnValue(
      new Promise<SubmitResult>((resolve) => {
        finish = resolve;
      }),
    );
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog);

    await submit(user, dialog);

    const sending = await within(dialog).findByRole("button", { name: "Enviando…" });
    expect(sending).toBeDisabled();
    expect(sending).toHaveAttribute("aria-busy", "true");
    expect(nameField(dialog)).toBeDisabled();
    expect(inviteField(dialog)).toBeDisabled();
    await user.click(sending);
    expect(mocks.submitExistingGroup).toHaveBeenCalledTimes(1);

    finish({ ok: false, code: "RATE_LIMITED" });

    expect(
      await within(dialog).findByRole("button", { name: "Enviar para análise" }),
    ).toBeEnabled();
    expect(nameField(dialog)).toBeEnabled();
  });

  it("reports a failed Turnstile check without calling the service", async () => {
    const user = userEvent.setup({ delay: null });
    mocks.getToken.mockRejectedValue(new Error("turnstile error"));
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog);

    await submit(user, dialog);

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(ptBR.errors.turnstileFailed);
    expect(mocks.submitExistingGroup).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("button", { name: "Enviar para análise" })).toBeEnabled();
  });

  it("requests a fresh token on each attempt", async () => {
    const user = userEvent.setup({ delay: null });
    mocks.getToken.mockResolvedValueOnce("first").mockResolvedValueOnce("second");
    mocks.submitExistingGroup.mockResolvedValueOnce({ ok: false, code: "RATE_LIMITED" });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog);

    await submit(user, dialog);
    await within(dialog).findByRole("alert");
    await submit(user, dialog);

    await waitFor(() => expect(mocks.submitExistingGroup).toHaveBeenCalledTimes(2));
    expect(mocks.submitExistingGroup.mock.calls.map((call) => call[1])).toEqual([
      "first",
      "second",
    ]);
  });
});

describe("AdminStep thank-you and drafts", () => {
  it("replaces the body with the thank-you state and starts clean on the next open", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog);

    await submit(user, dialog);

    expect(
      await within(dialog).findByRole("heading", { name: ptBR.form.thanksTitle }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.form.thanksBody)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Voltar" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();

    const buttons = within(dialog).getAllByRole("button", { name: "Fechar" });
    await user.click(buttons[buttons.length - 1] as HTMLElement);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const reopened = await openStep(user, ADMIN_CARD);
    expect(nameField(reopened)).toHaveValue("");
    expect(inviteField(reopened)).toHaveValue("");
  });

  it("keeps the draft when going Back and returning", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await pasteInto(user, nameField(dialog), "Calouros");
    await chooseCategory(user, dialog, "Educação");
    await pasteInto(user, inviteField(dialog), GROUP_CODE);
    await typePhone(user, dialog);
    await user.click(within(dialog).getByRole("radio", { name: "Canal" }));

    await user.click(within(dialog).getByRole("button", { name: "Voltar" }));
    await user.click(within(dialog).getByRole("button", { name: ADMIN_CARD }));

    expect(nameField(dialog)).toHaveValue("Calouros");
    expect(categoryField(dialog)).toHaveTextContent("Educação");
    expect(inviteField(dialog)).toHaveValue(GROUP_CODE);
    expect(phoneField(dialog)).toHaveValue("(31) 99999-9999");
    expect(within(dialog).getByRole("radio", { name: "Canal" })).toBeChecked();
  });

  it("clears the draft when the modal closes", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await pasteInto(user, nameField(dialog), "Calouros");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const reopened = await openStep(user, ADMIN_CARD);

    expect(nameField(reopened)).toHaveValue("");
  });
});

describe("AdminStep privacy", () => {
  it("shows the notice, the callout and the false-reports line", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);

    expect(within(dialog).getByText(ptBR.suggest.admin.notice)).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.suggest.rules.checkExisting)).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.suggest.falseReports)).toBeInTheDocument();
  });

  it("never writes the phone or the invite code to the console or outside their inputs", async () => {
    const user = userEvent.setup({ delay: null });
    const spies = consoleSpies();
    mocks.submitExistingGroup
      .mockResolvedValueOnce({ ok: false, code: "ALREADY_LISTED" })
      .mockResolvedValueOnce({ ok: true });
    renderSuggest();
    const dialog = await openStep(user, ADMIN_CARD);
    await fillValid(user, dialog);

    await submit(user, dialog);
    await within(dialog).findByRole("alert");
    expect(document.body.textContent).not.toContain(GROUP_CODE);
    expect(document.body.textContent).not.toContain(VALID_PHONE_DIGITS);
    expect(document.body.innerHTML).not.toContain(`href="${GROUP_CODE}`);

    await submit(user, dialog);
    await within(dialog).findByRole("heading", { name: ptBR.form.thanksTitle });
    expect(document.body.innerHTML).not.toContain(GROUP_CODE);
    expect(document.body.innerHTML).not.toContain(VALID_PHONE_DIGITS);
    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });
});
