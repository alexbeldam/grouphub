import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ReportDialog } from "@/components/features/ReportDialog/ReportDialog";
import { ReportProvider } from "@/components/features/ReportProvider/ReportProvider";
import { SuggestDialog } from "@/components/features/SuggestDialog/SuggestDialog";
import { SuggestProvider } from "@/components/features/SuggestProvider/SuggestProvider";
import { DirectoryHost } from "@/pages/DirectoryHost/DirectoryHost";
import { makeCategory, makeGroup } from "@/utils/testFactories";
import "@/i18n";

const fetchGroupsMock = vi.hoisted(() => vi.fn());

vi.mock("@/services/groups", () => ({
  GROUPS_QUERY_KEY: ["groups"],
  fetchGroups: fetchGroupsMock,
}));

const education = makeCategory({ id: "edu", name: "Educação", sort_order: 1 });
const sports = makeCategory({ id: "sports", name: "Esportes", sort_order: 2 });

const groups = [
  makeGroup({ id: "calc", name: "Cálculo", categories: education, category_id: "edu" }),
  makeGroup({
    id: "soccer",
    name: "Futebol",
    kind: "channel",
    categories: sports,
    category_id: "sports",
  }),
  makeGroup({
    id: "volley",
    name: "Vôlei",
    status: "full",
    categories: sports,
    category_id: "sports",
  }),
];

function renderPage(seed?: typeof groups) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (seed) {
    client.setQueryData(["groups"], seed);
  }
  const view = render(
    <QueryClientProvider client={client}>
      <SuggestProvider>
        <ReportProvider>
          <DirectoryHost />
          <SuggestDialog />
          <ReportDialog />
        </ReportProvider>
      </SuggestProvider>
    </QueryClientProvider>,
  );
  return { client, ...view };
}

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? matches : false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

const searchbox = () => screen.getByRole("searchbox", { name: "Buscar grupos e canais" });
const trigger = (name: RegExp) => screen.getByRole("button", { name });

describe("DirectoryHost header", () => {
  beforeEach(() => {
    fetchGroupsMock.mockReset();
    fetchGroupsMock.mockResolvedValue(groups);
  });

  it("renders the page header above the sticky search region without making it sticky", () => {
    renderPage();

    const header = screen.getByRole("banner");

    expect(header).not.toHaveClass("sticky");
    expect(header).toContainElement(screen.getByRole("heading", { level: 1, name: "UFMGrupos" }));
    expect(screen.getByRole("main")).not.toContainElement(header);
    expect(header.compareDocumentPosition(searchbox())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});

describe("DirectoryHost About dialog", () => {
  beforeEach(() => {
    fetchGroupsMock.mockReset();
    fetchGroupsMock.mockResolvedValue(groups);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens from the header button and restores focus to it on close", async () => {
    const user = userEvent.setup();
    renderPage(groups);

    const button = within(screen.getByRole("banner")).getByRole("button", {
      name: "Sobre e regras",
    });
    await user.click(button);

    expect(screen.getByRole("dialog", { name: "Sobre e regras" })).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });

  it("opens from the footer button and restores focus to it on close", async () => {
    const user = userEvent.setup();
    renderPage(groups);

    const button = within(screen.getByRole("contentinfo")).getByRole("button", {
      name: "Sobre e regras",
    });
    await user.click(button);

    expect(screen.getByRole("dialog", { name: "Sobre e regras" })).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });
});

describe("DirectoryHost Suggest entries", () => {
  beforeEach(() => {
    fetchGroupsMock.mockReset();
    fetchGroupsMock.mockResolvedValue(groups);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function expectOpensOnChooseStep(opener: () => HTMLElement) {
    const user = userEvent.setup();
    const button = opener();

    await user.click(button);

    const dialog = screen.getByRole("dialog", { name: "Sugerir um grupo" });
    expect(within(dialog).getByText("Quem é você neste pedido?")).toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  }

  it("opens from the header pill", async () => {
    renderPage(groups);

    await expectOpensOnChooseStep(() =>
      within(screen.getByRole("banner")).getByRole("button", { name: "Sugerir grupo" }),
    );
  });

  it("opens from the footer link", async () => {
    renderPage(groups);

    await expectOpensOnChooseStep(() =>
      within(screen.getByRole("contentinfo")).getByRole("button", { name: "Sugerir um grupo" }),
    );
  });

  it("opens from the empty search state", async () => {
    const user = userEvent.setup();
    renderPage(groups);
    await user.type(searchbox(), "zzzzzz");

    await expectOpensOnChooseStep(() =>
      within(screen.getByRole("main")).getByRole("button", { name: "Sugerir um grupo" }),
    );
  });
});

describe("DirectoryHost search and filters", () => {
  beforeEach(() => {
    fetchGroupsMock.mockReset();
    fetchGroupsMock.mockResolvedValue(groups);
  });

  it("disables search and filters until the first load finishes", async () => {
    renderPage();

    expect(searchbox()).toBeDisabled();
    await waitFor(() => expect(searchbox()).toBeEnabled());
  });

  it("keeps search disabled when the first load fails", async () => {
    fetchGroupsMock.mockRejectedValue(new Error("offline"));
    renderPage();

    await screen.findByRole("alert");

    expect(searchbox()).toBeDisabled();
  });

  it("starts collapsed and shows every category", async () => {
    renderPage();

    await screen.findByText(/Educação \(1\)/);

    expect(trigger(/Educação/)).toHaveAttribute("aria-expanded", "false");
    expect(trigger(/Esportes/)).toHaveAttribute("aria-expanded", "false");
  });

  it("hides categories without matches, updates counts and expands the rest", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);

    await userEvent.type(searchbox(), "educacao");

    expect(screen.queryByRole("button", { name: /Esportes/ })).not.toBeInTheDocument();
    expect(trigger(/Educação/)).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Cálculo")).toBeVisible();
  });

  it("counts only the matching groups in each category", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);

    await userEvent.click(screen.getByRole("button", { name: "Lotado" }));

    expect(screen.getByText(/Esportes \(1\)/)).toBeInTheDocument();
    expect(screen.queryByText(/Educação/)).not.toBeInTheDocument();
  });

  it("announces the result count in a polite live region", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);

    await userEvent.type(searchbox(), "futebol");

    const status = screen.getByText("1 resultado");
    expect(status).toHaveAttribute("aria-live", "polite");
  });

  it("clears Full when Channels is chosen", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);

    await userEvent.click(screen.getByRole("button", { name: "Lotado" }));
    await userEvent.click(screen.getByRole("button", { name: "Canais" }));

    expect(screen.queryByRole("button", { name: "Lotado" })).not.toBeInTheDocument();
    expect(screen.getByText("Futebol")).toBeInTheDocument();
  });

  it("keeps a manual collapse until the next change", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);
    await userEvent.type(searchbox(), "es");

    await userEvent.click(trigger(/Esportes/));
    expect(trigger(/Esportes/)).toHaveAttribute("aria-expanded", "false");

    await userEvent.type(searchbox(), "p");
    expect(trigger(/Esportes/)).toHaveAttribute("aria-expanded", "true");
  });

  it("restores the collapsed default on reset", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);
    await userEvent.type(searchbox(), "educacao");

    await userEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));

    expect(searchbox()).toHaveValue("");
    expect(trigger(/Educação/)).toHaveAttribute("aria-expanded", "false");
    expect(trigger(/Esportes/)).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).not.toBeInTheDocument();
  });

  it("shows the empty state with an enabled suggest button when nothing matches", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);

    await userEvent.type(searchbox(), "zzzzqq");

    expect(screen.getByRole("heading", { name: "Nenhum grupo encontrado" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByRole("button", { name: "Sugerir um grupo" }),
    ).toBeEnabled();
    expect(screen.getByText("0 resultados")).toBeInTheDocument();
  });

  it("lets the results row wrap so the expand button never widens a narrow page", async () => {
    renderPage();
    await screen.findByText(/Educação \(1\)/);

    expect(screen.getByText(/resultados?$/).parentElement).toHaveClass("flex-wrap");
  });

  it("opens the group detail from a card and closes it on Escape", async () => {
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: /Educação/ }));

    await userEvent.click(screen.getByRole("button", { name: /Cálculo/ }));
    expect(screen.getByRole("dialog", { name: "Cálculo" })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("DirectoryHost data states", () => {
  beforeEach(() => {
    fetchGroupsMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows a busy skeleton and disables search and filters on the first load", async () => {
    fetchGroupsMock.mockReturnValue(new Promise(() => undefined));
    renderPage();

    expect(screen.getByRole("status", { name: "Carregando grupos..." })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(searchbox()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Grupos" })).toBeDisabled();
  });

  it("shows the full error state with retry when the first load fails", async () => {
    fetchGroupsMock.mockRejectedValueOnce(new Error("offline"));
    renderPage();

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent("Não foi possível carregar a lista");
    expect(searchbox()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Grupos" })).toBeDisabled();
    expect(screen.queryByRole("status", { name: "Carregando grupos..." })).not.toBeInTheDocument();
  });

  it("retries after a first-load failure and replaces the error with the list", async () => {
    fetchGroupsMock.mockRejectedValueOnce(new Error("offline"));
    fetchGroupsMock.mockResolvedValue(groups);
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    await screen.findByText(/Educação \(1\)/);

    expect(fetchGroupsMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(searchbox()).toBeEnabled();
  });

  it("keeps cached groups and shows an outdated notice when the refresh fails", async () => {
    fetchGroupsMock.mockRejectedValue(new Error("offline"));
    renderPage(groups);

    const notice = await screen.findByRole("status");

    expect(notice).toHaveTextContent("Os dados podem estar desatualizados");
    expect(screen.getByText(/Educação \(1\)/)).toBeInTheDocument();
    expect(searchbox()).toBeEnabled();
  });

  it("clears the outdated notice when retry succeeds", async () => {
    fetchGroupsMock.mockRejectedValueOnce(new Error("offline"));
    fetchGroupsMock.mockResolvedValue(groups);
    renderPage(groups);
    await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());

    expect(screen.getByText(/Educação \(1\)/)).toBeInTheDocument();
  });

  it("shows the empty directory message with search disabled when there are no groups", async () => {
    fetchGroupsMock.mockResolvedValue([]);
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Ainda não há grupos por aqui" }),
    ).toBeInTheDocument();
    expect(searchbox()).toBeDisabled();
    expect(
      within(screen.getByRole("main")).queryByRole("button", { name: /Sugerir um grupo/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps accordion, filters and the open detail when background data replaces the list", async () => {
    fetchGroupsMock.mockResolvedValue(groups);
    const { client } = renderPage(groups);
    await screen.findByText(/Esportes \(2\)/);
    const search = searchbox();
    await userEvent.type(search, "es");
    await userEvent.click(screen.getByRole("button", { name: /Futebol/ }));
    fetchGroupsMock.mockResolvedValue(
      groups.map((group) => ({ ...group, description: "Atualizado" })),
    );

    await act(() => client.invalidateQueries({ queryKey: ["groups"] }));

    expect(search).toHaveValue("es");
    expect(screen.getByRole("dialog", { name: "Futebol" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Esportes/, hidden: true })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("renders the static footer after the main content", async () => {
    fetchGroupsMock.mockResolvedValue(groups);
    renderPage();
    await screen.findByText(/Educação \(1\)/);

    const footer = screen.getByRole("contentinfo");

    expect(screen.getByRole("main")).not.toContainElement(footer);
    expect(screen.getByRole("main").compareDocumentPosition(footer)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("marks the page root when the user prefers reduced motion", () => {
    stubReducedMotion(true);
    fetchGroupsMock.mockResolvedValue(groups);

    const { container } = renderPage();

    expect(container.firstElementChild).toHaveAttribute("data-reduced-motion", "true");
  });

  it("leaves the page root unmarked when motion is allowed", () => {
    stubReducedMotion(false);
    fetchGroupsMock.mockResolvedValue(groups);

    const { container } = renderPage();

    expect(container.firstElementChild).not.toHaveAttribute("data-reduced-motion");
  });

  it("orders headings with a single h1 before any h2", async () => {
    fetchGroupsMock.mockResolvedValue(groups);
    renderPage();
    await screen.findByText(/Esportes \(2\)/);

    const [first, ...rest] = screen.getAllByRole("heading").map((heading) => heading.tagName);

    expect(first).toBe("H1");
    expect(rest.length).toBeGreaterThan(0);
    expect(rest.every((tag) => tag === "H2")).toBe(true);
  });
});

describe("DirectoryHost accessibility", () => {
  beforeEach(() => {
    fetchGroupsMock.mockReset();
  });

  it("has no violations while loading", async () => {
    fetchGroupsMock.mockReturnValue(new Promise(() => undefined));
    const { container } = renderPage();

    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no violations after a failed first load", async () => {
    fetchGroupsMock.mockRejectedValue(new Error("offline"));
    const { container } = renderPage();
    await screen.findByRole("alert");

    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no violations with stale data", async () => {
    fetchGroupsMock.mockRejectedValue(new Error("offline"));
    const { container } = renderPage(groups);
    await screen.findByRole("status");

    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no violations with data and an expanded category", async () => {
    fetchGroupsMock.mockResolvedValue(groups);
    const { container } = renderPage();
    await userEvent.click(await screen.findByRole("button", { name: /Esportes/ }));

    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no violations for the empty directory", async () => {
    fetchGroupsMock.mockResolvedValue([]);
    const { container } = renderPage();
    await screen.findByRole("heading", { name: "Ainda não há grupos por aqui" });

    expect(await axe(container)).toHaveNoViolations();
  });
});
