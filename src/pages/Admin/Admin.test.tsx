import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { Admin } from "@/pages/Admin/Admin";
import { AdminSignInError, type AdminSession } from "@/services/adminAuth";
import { AdminSessionExpiredError } from "@/services/adminCounts";

const auth = vi.hoisted(() => ({
  getAdminSession: vi.fn(),
  signInAdmin: vi.fn(),
  signOutAdmin: vi.fn(),
  subscribeToAdminSession: vi.fn(),
}));
const counts = vi.hoisted(() => ({ fetchPendingCounts: vi.fn() }));
const submissionsService = vi.hoisted(() => ({ fetchPendingSubmissions: vi.fn() }));
const reportsService = vi.hoisted(() => ({ fetchPendingReports: vi.fn() }));
const categoriesService = vi.hoisted(() => ({ fetchAdminCategoryList: vi.fn() }));
const groupsService = vi.hoisted(() => ({
  fetchAdminGroups: vi.fn(),
  fetchAdminCategories: vi.fn(),
}));

vi.mock("@/services/adminAuth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminAuth")>()),
  ...auth,
}));
vi.mock("@/services/adminSubmissions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminSubmissions")>()),
  ...submissionsService,
}));
vi.mock("@/services/adminReports", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminReports")>()),
  ...reportsService,
}));
vi.mock("@/services/adminCategories", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminCategories")>()),
  ...categoriesService,
}));
vi.mock("@/services/adminGroups", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminGroups")>()),
  ...groupsService,
}));
vi.mock("@/services/adminCounts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/adminCounts")>()),
  ...counts,
}));

const ADMIN: AdminSession = { email: "admin@example.com" };
const GENERIC_FAILURE = "E-mail ou senha incorretos.";

let emitSession: (session: AdminSession | null) => void = () => {};

function renderAdmin(path = "/admin") {
  return render(
    <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path='/admin/*' element={<Admin />} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

async function signIn(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("E-mail"), email);
  await user.type(screen.getByLabelText("Senha"), password);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("Admin", () => {
  beforeEach(() => {
    Object.values(auth).forEach((mock) => mock.mockReset());
    counts.fetchPendingCounts.mockReset();
    counts.fetchPendingCounts.mockResolvedValue({ submissions: 7, reports: 0 });
    submissionsService.fetchPendingSubmissions.mockReset();
    submissionsService.fetchPendingSubmissions.mockResolvedValue([]);
    reportsService.fetchPendingReports.mockReset();
    reportsService.fetchPendingReports.mockResolvedValue([]);
    auth.getAdminSession.mockResolvedValue(null);
    auth.signOutAdmin.mockResolvedValue(undefined);
    auth.subscribeToAdminSession.mockImplementation(
      (listener: (session: AdminSession | null) => void) => {
        emitSession = listener;
        return () => {};
      },
    );
  });

  afterEach(() => {
    document.head.querySelectorAll("meta[name='robots']").forEach((meta) => meta.remove());
  });

  describe("session restore", () => {
    it("shows only the checking state, never the form, while the session loads", async () => {
      auth.getAdminSession.mockReturnValue(new Promise(() => {}));

      renderAdmin();

      expect(await screen.findByRole("status")).toHaveTextContent("Verificando sua sessão…");
      expect(screen.queryByLabelText("E-mail")).not.toBeInTheDocument();
      expect(counts.fetchPendingCounts).not.toHaveBeenCalled();
    });

    it("shows the shell on a stored session without ever rendering the form", async () => {
      auth.getAdminSession.mockResolvedValue(ADMIN);

      renderAdmin();

      expect(await screen.findByRole("link", { name: /^Submissões/ })).toBeInTheDocument();
      expect(screen.queryByLabelText("E-mail")).not.toBeInTheDocument();
    });

    it("keeps the session across a remount", async () => {
      auth.getAdminSession.mockResolvedValue(ADMIN);

      const first = renderAdmin();
      await screen.findByRole("link", { name: /^Submissões/ });
      first.unmount();
      renderAdmin();

      expect(await screen.findByRole("link", { name: /^Submissões/ })).toBeInTheDocument();
    });
  });

  describe("signed out", () => {
    it("shows only the login form and fires no admin query", async () => {
      renderAdmin();

      expect(await screen.findByRole("heading", { name: "Entrar no painel" })).toBeInTheDocument();
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
      expect(counts.fetchPendingCounts).not.toHaveBeenCalled();
    });

    it("toggles password visibility from a 44px control", async () => {
      const user = userEvent.setup();
      renderAdmin();

      const toggle = await screen.findByRole("button", { name: "Mostrar senha" });
      expect(toggle).toHaveClass("size-11");
      expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");
      await user.click(toggle);

      expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "text");
      expect(screen.getByRole("button", { name: "Ocultar senha" })).toBeInTheDocument();
    });

    it("signs in on Enter and lands on the submissions tab", async () => {
      auth.signInAdmin.mockImplementation(() => {
        auth.getAdminSession.mockResolvedValue(ADMIN);
        return Promise.resolve();
      });
      const user = userEvent.setup();
      renderAdmin();

      await user.type(await screen.findByLabelText("E-mail"), "admin@example.com");
      await user.type(screen.getByLabelText("Senha"), "secret{Enter}");

      const tab = await screen.findByRole("link", { name: /^Submissões/ });
      expect(auth.signInAdmin).toHaveBeenCalledWith("admin@example.com", "secret");
      await waitFor(() => expect(tab).toHaveAttribute("aria-current", "page"));
    });

    it("shows the same message and keeps the typed values for a wrong email or password", async () => {
      auth.signInAdmin.mockRejectedValue(new AdminSignInError());
      renderAdmin();

      await signIn("nobody@example.com", "whatever");
      const firstAlert = await screen.findByRole("alert");
      expect(firstAlert).toHaveTextContent(GENERIC_FAILURE);
      expect(screen.getByLabelText("E-mail")).toHaveValue("nobody@example.com");
      expect(screen.getByLabelText("Senha")).toHaveValue("whatever");

      const user = userEvent.setup();
      await user.clear(screen.getByLabelText("E-mail"));
      await user.type(screen.getByLabelText("E-mail"), "admin@example.com");
      await user.click(screen.getByRole("button", { name: "Entrar" }));

      await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(GENERIC_FAILURE));
    });

    it("disables the form and marks it busy while signing in", async () => {
      let finish: () => void = () => {};
      auth.signInAdmin.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
      renderAdmin();

      await signIn("admin@example.com", "secret");

      const button = await screen.findByRole("button", { name: "Entrando…" });
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute("aria-busy", "true");
      expect(screen.getByLabelText("E-mail")).toBeDisabled();
      await act(async () => finish());
    });
  });

  describe("signed in", () => {
    beforeEach(() => {
      auth.getAdminSession.mockResolvedValue(ADMIN);
    });

    it("signs out back to the login form and refetches fresh data on the next sign-in", async () => {
      auth.signInAdmin.mockResolvedValue(undefined);
      const user = userEvent.setup();
      renderAdmin();
      await screen.findByRole("link", { name: /^Submissões/ });
      await waitFor(() => expect(counts.fetchPendingCounts).toHaveBeenCalledTimes(1));

      await user.click(screen.getByRole("button", { name: "Sair" }));

      expect(await screen.findByRole("heading", { name: "Entrar no painel" })).toBeInTheDocument();
      expect(auth.signOutAdmin).toHaveBeenCalledOnce();
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

      await signIn("admin@example.com", "secret");
      await screen.findByRole("link", { name: /^Submissões/ });
      await waitFor(() => expect(counts.fetchPendingCounts).toHaveBeenCalledTimes(2));
    });

    it("returns to login with the expiry notice when the session ends elsewhere", async () => {
      renderAdmin();
      await screen.findByRole("link", { name: /^Submissões/ });

      act(() => emitSession(null));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Sua sessão expirou. Entre de novo.",
      );
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    });

    it("returns to login with the expiry notice when a query is unauthorized", async () => {
      counts.fetchPendingCounts.mockRejectedValue(new AdminSessionExpiredError());

      renderAdmin();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Sua sessão expirou. Entre de novo.",
      );
      expect(auth.signOutAdmin).toHaveBeenCalled();
    });

    it("redirects /admin to the submissions tab and marks only it as current", async () => {
      renderAdmin("/admin");

      const nav = await screen.findByRole("navigation");
      const currentTabs = () =>
        within(nav)
          .getAllByRole("link")
          .filter((link) => link.getAttribute("aria-current") === "page");
      await waitFor(() => expect(currentTabs()).toHaveLength(1));
      expect(currentTabs()[0]).toHaveTextContent("Submissões");
      expect(await screen.findByText("Nenhum pedido pendente.")).toBeInTheDocument();
    });

    it("renders the reports queue on its tab", async () => {
      renderAdmin("/admin/reports");

      expect(await screen.findByText("Nenhum problema pendente.")).toBeInTheDocument();
    });

    it("renders the categories manager on its tab", async () => {
      categoriesService.fetchAdminCategoryList.mockResolvedValue([
        { id: "c1", name: "Calculo", groupCount: 0, pendingSubmissionCount: 0 },
      ]);
      renderAdmin("/admin/categories");

      expect(await screen.findByText("1 categoria")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Renomear Calculo" })).toBeInTheDocument();
    });

    it("renders the groups manager on its tab", async () => {
      groupsService.fetchAdminGroups.mockResolvedValue([]);
      groupsService.fetchAdminCategories.mockResolvedValue([]);
      renderAdmin("/admin/groups");

      expect(
        await screen.findByRole("searchbox", { name: "Buscar grupos e canais" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Novo grupo ou canal" })).toBeInTheDocument();
    });

    it("links back to the public directory and offers the theme toggle", async () => {
      renderAdmin();

      expect(
        await screen.findByRole("link", { name: "Abrir o diretório público" }),
      ).toHaveAttribute("href", "/");
      expect(screen.getByRole("button", { name: /Mudar para o tema/ })).toBeInTheDocument();
    });
  });

  describe("noindex", () => {
    it("adds a robots noindex meta while mounted and removes it on leave", async () => {
      const view = renderAdmin();
      await screen.findByRole("heading", { name: "Entrar no painel" });

      expect(document.head.querySelector("meta[name='robots']")).toHaveAttribute(
        "content",
        "noindex",
      );
      view.unmount();

      expect(document.head.querySelector("meta[name='robots']")).toBeNull();
    });
  });
});
