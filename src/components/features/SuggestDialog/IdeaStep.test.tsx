import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useImperativeHandle, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ptBR from "@/locales/pt-BR.json";
import {
  chooseCategory,
  createCategory,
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
  submitGroupIdea: vi.fn(),
  getToken: vi.fn(),
  fetchGroups: vi.fn(),
}));

vi.mock("@/services/suggestion", () => ({
  submitExistingGroup: vi.fn(),
  submitGroupIdea: mocks.submitGroupIdea,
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
const IDEA_CARD = /Tenho uma ideia de grupo/;
const PITCH = "Um grupo para combinar monitorias de cálculo entre os alunos.";

beforeEach(() => {
  stubWideViewport();
  mocks.fetchGroups.mockResolvedValue([
    makeGroup({ id: "g1", categories: education, category_id: "edu" }),
  ]);
  mocks.getToken.mockResolvedValue("token-1");
  mocks.submitGroupIdea.mockResolvedValue({ ok: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});

const nameField = (dialog: HTMLElement) => within(dialog).getByRole("textbox", { name: /^Nome/ });
const pitchField = (dialog: HTMLElement) =>
  within(dialog).getByRole("textbox", { name: /^Para que serve o grupo/ });
const phoneField = (dialog: HTMLElement) =>
  within(dialog).getByRole("textbox", { name: "Seu WhatsApp (opcional)" });
const consentBox = (dialog: HTMLElement) =>
  within(dialog).queryByRole("checkbox", { name: /Concordo em ser contatado/ });

async function fillRequired(user: User, dialog: HTMLElement) {
  await pasteInto(user, nameField(dialog), "Monitoria de Cálculo");
  await createCategory(user, dialog, "Monitorias");
  await pasteInto(user, pitchField(dialog), PITCH);
}

async function submit(user: User, dialog: HTMLElement) {
  await user.click(within(dialog).getByRole("button", { name: "Enviar ideia" }));
}

describe("IdeaStep layout", () => {
  it("has no invite, kind toggle or admin declaration, and shows the hint and rules", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);

    expect(within(dialog).queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("textbox", { name: /convite/ })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("checkbox")).not.toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.suggest.idea.phoneHint)).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.suggest.rules.checkExisting)).toBeInTheDocument();
    expect(within(dialog).getByText(ptBR.suggest.falseReports)).toBeInTheDocument();
  });
});

describe("IdeaStep validation", () => {
  it("focuses the name when the form is empty and shows the summary", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);

    await submit(user, dialog);

    expect(within(dialog).getByRole("alert")).toHaveTextContent(ptBR.errors.formSummary);
    await waitFor(() => expect(nameField(dialog)).toHaveFocus());
    expect(mocks.submitGroupIdea).not.toHaveBeenCalled();
  });

  it("rejects a pitch under 20 characters and focuses it", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await pasteInto(user, nameField(dialog), "Monitoria de Cálculo");
    await chooseCategory(user, dialog, "Educação");
    await pasteInto(user, pitchField(dialog), "x".repeat(19));

    await submit(user, dialog);

    expect(within(dialog).getByText(ptBR.fields.pitchInvalid)).toBeInTheDocument();
    await waitFor(() => expect(pitchField(dialog)).toHaveFocus());
    expect(mocks.submitGroupIdea).not.toHaveBeenCalled();
  });

  it("requires no consent without a phone and makes it required once a phone is typed", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await fillRequired(user, dialog);
    expect(consentBox(dialog)).not.toBeInTheDocument();

    await typePhone(user, dialog);
    const consent = consentBox(dialog);
    expect(consent).toBeInTheDocument();
    await submit(user, dialog);

    expect(mocks.submitGroupIdea).not.toHaveBeenCalled();
    await waitFor(() => expect(consent).toHaveFocus());
  });

  it("blocks an incomplete phone", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await fillRequired(user, dialog);
    await pasteInto(user, phoneField(dialog), "319");
    await user.click(consentBox(dialog) as HTMLElement);

    await submit(user, dialog);

    expect(mocks.submitGroupIdea).not.toHaveBeenCalled();
    await waitFor(() => expect(phoneField(dialog)).toHaveFocus());
  });
});

describe("IdeaStep payload and results", () => {
  it("sends an idea with no phone as a null contact", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await fillRequired(user, dialog);

    await submit(user, dialog);

    await waitFor(() => expect(mocks.submitGroupIdea).toHaveBeenCalledTimes(1));
    expect(mocks.submitGroupIdea).toHaveBeenCalledWith(
      {
        groupName: "Monitoria de Cálculo",
        category: { suggestedCategoryName: "Monitorias" },
        pitch: PITCH,
        contactWhatsapp: null,
      },
      "token-1",
    );
  });

  it("sends the E.164 phone when typed with consent", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await pasteInto(user, nameField(dialog), "Monitoria de Cálculo");
    await chooseCategory(user, dialog, "Educação");
    await pasteInto(user, pitchField(dialog), PITCH);
    await typePhone(user, dialog);
    await user.click(consentBox(dialog) as HTMLElement);

    await submit(user, dialog);

    await waitFor(() => expect(mocks.submitGroupIdea).toHaveBeenCalledTimes(1));
    expect(mocks.submitGroupIdea.mock.calls[0]?.[0]).toMatchObject({
      category: { categoryId: "edu" },
      contactWhatsapp: `+55${VALID_PHONE_DIGITS}`,
    });
  });

  it.each([
    ["RATE_LIMITED", ptBR.errors.rateLimited],
    ["TURNSTILE_FAILED", ptBR.errors.turnstileFailed],
    ["INVALID_PAYLOAD", ptBR.errors.invalidPayload],
    ["NETWORK", ptBR.errors.network],
    ["UNKNOWN", ptBR.errors.generic],
  ])("shows the message for %s and keeps the typed data", async (code, message) => {
    const user = userEvent.setup({ delay: null });
    mocks.submitGroupIdea.mockResolvedValue({ ok: false, code });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await fillRequired(user, dialog);

    await submit(user, dialog);

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(nameField(dialog)).toHaveValue("Monitoria de Cálculo");
    expect(pitchField(dialog)).toHaveValue(PITCH);
    expect(within(dialog).getByRole("button", { name: "Enviar ideia" })).toBeEnabled();
  });

  it("shows the thank-you state on success and starts clean on the next open", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await fillRequired(user, dialog);

    await submit(user, dialog);

    expect(
      await within(dialog).findByRole("heading", { name: ptBR.form.thanksTitle }),
    ).toBeInTheDocument();
    const buttons = within(dialog).getAllByRole("button", { name: "Fechar" });
    await user.click(buttons[buttons.length - 1] as HTMLElement);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const reopened = await openStep(user, IDEA_CARD);
    expect(nameField(reopened)).toHaveValue("");
    expect(pitchField(reopened)).toHaveValue("");
  });

  it("keeps the draft across Back", async () => {
    const user = userEvent.setup({ delay: null });
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await pasteInto(user, nameField(dialog), "Monitoria");
    await pasteInto(user, pitchField(dialog), "Um pitch ainda curto");

    await user.click(within(dialog).getByRole("button", { name: "Voltar" }));
    await user.click(within(dialog).getByRole("button", { name: IDEA_CARD }));

    expect(nameField(dialog)).toHaveValue("Monitoria");
    expect(pitchField(dialog)).toHaveValue("Um pitch ainda curto");
  });

  it("never writes the phone to the console or the DOM outside its input", async () => {
    const user = userEvent.setup({ delay: null });
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    renderSuggest();
    const dialog = await openStep(user, IDEA_CARD);
    await fillRequired(user, dialog);
    await typePhone(user, dialog);
    await user.click(consentBox(dialog) as HTMLElement);

    await submit(user, dialog);
    await within(dialog).findByRole("heading", { name: ptBR.form.thanksTitle });

    expect(document.body.innerHTML).not.toContain(VALID_PHONE_DIGITS);
    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });
});
