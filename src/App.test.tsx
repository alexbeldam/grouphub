import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/App";
import { GroupsDataProvider } from "@/components/features/GroupsDataProvider/GroupsDataProvider";
import "@/i18n";

const fetchMock = vi.hoisted(() => {
  const mock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", mock);
  return mock;
});

const renderAt = (path: string) =>
  render(
    <GroupsDataProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </GroupsDataProvider>,
  );

describe("App routing", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        new Response("[]", { status: 200, headers: { "content-type": "application/json" } }),
      ),
    );
  });

  it("renders the directory at the root route", async () => {
    renderAt("/");

    expect(screen.getByRole("heading", { name: "UFMGrupos" })).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Ainda não há grupos por aqui" }),
      ).toBeInTheDocument(),
    );
  });

  it("serves the admin login at /admin without a session", async () => {
    renderAt("/admin");

    expect(await screen.findByRole("heading", { name: "Entrar no painel" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao diretório" })).toHaveAttribute("href", "/");
  });

  it("closes an open suggest dialog when the route changes", async () => {
    const user = userEvent.setup();
    let navigateTo: (path: string) => void = () => undefined;
    function NavigationProbe() {
      navigateTo = useNavigate();
      return null;
    }
    render(
      <GroupsDataProvider>
        <MemoryRouter initialEntries={["/"]}>
          <NavigationProbe />
          <App />
        </MemoryRouter>
      </GroupsDataProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Sugerir grupo" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    act(() => navigateTo("/admin"));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("does not load the admin code for the public route", async () => {
    const adminLoaded = vi.fn();
    vi.doMock("@/pages/Admin/Admin", () => {
      adminLoaded();
      return { Admin: () => null };
    });

    renderAt("/");
    await screen.findByRole("heading", { name: "UFMGrupos" });

    expect(adminLoaded).not.toHaveBeenCalled();
    vi.doUnmock("@/pages/Admin/Admin");
  });
});
