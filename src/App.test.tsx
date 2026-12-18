import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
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

    expect(screen.getByRole("heading", { name: "GroupHub" })).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Ainda não há grupos por aqui" }),
      ).toBeInTheDocument(),
    );
  });

  it("renders the admin placeholder with a link back", () => {
    renderAt("/admin");

    expect(screen.getByText("Painel administrativo em breve.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao diretório" })).toHaveAttribute("href", "/");
  });
});
