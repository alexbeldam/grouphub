import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminCategories } from "@/components/features/AdminCategories/AdminCategories";
import { Toaster } from "@/components/ui/sonner";
import { AdminActionError } from "@/services/adminGroups";
import type { AdminCategory } from "@/types/domain";
import "@/i18n";

const mocks = vi.hoisted(() => ({
  fetchAdminCategoryList: vi.fn(),
  renameCategory: vi.fn(),
  moveCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

vi.mock("@/services/adminCategories", () => mocks);

const onSessionExpired = vi.fn();

function category(id: string, name: string, groups = 0, submissions = 0): AdminCategory {
  return { id, name, groupCount: groups, pendingSubmissionCount: submissions };
}

const CALCULO = category("c1", "Calculo", 3, 0);
const FISICA = category("c2", "Fisica");
const QUIMICA = category("c3", "Quimica", 0, 1);

function renderCategories() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminCategories onSessionExpired={onSessionExpired} />
      <Toaster />
    </QueryClientProvider>,
  );
}

function rowNames(): string[] {
  return screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent ?? "");
}

beforeEach(() => {
  mocks.fetchAdminCategoryList.mockResolvedValue([CALCULO, FISICA, QUIMICA]);
  mocks.renameCategory.mockResolvedValue(undefined);
  mocks.moveCategory.mockResolvedValue(undefined);
  mocks.deleteCategory.mockResolvedValue(undefined);
});

afterEach(() => {
  toast.dismiss();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  onSessionExpired.mockReset();
});

describe("list", () => {
  it("shows the categories in the server order with the count line and group badges", async () => {
    renderCategories();

    expect(await screen.findByText("3 categorias")).toBeInTheDocument();
    expect(rowNames()).toEqual(["Calculo", "Fisica", "Quimica"]);
    expect(screen.getByLabelText("3 grupos")).toBeInTheDocument();
  });

  it("explains what the arrows do", async () => {
    renderCategories();

    expect(
      await screen.findByText(
        "A ordem aqui é a ordem das categorias no diretório público. Use as setas para subir ou descer.",
      ),
    ).toBeInTheDocument();
  });

  it("numbers each category by its position", async () => {
    renderCategories();
    await screen.findByText("3 categorias");

    expect(screen.getByLabelText("Posição 1")).toHaveTextContent("1");
    expect(screen.getByLabelText("Posição 2")).toHaveTextContent("2");
    expect(screen.getByLabelText("Posição 3")).toHaveTextContent("3");
  });

  it("disables Subir on the first row and Descer on the last", async () => {
    renderCategories();
    await screen.findByText("3 categorias");

    expect(screen.getByRole("button", { name: "Subir Calculo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Descer Calculo" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Subir Quimica" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Descer Quimica" })).toBeDisabled();
  });

  it("shows a retry panel when the first load fails", async () => {
    mocks.fetchAdminCategoryList.mockRejectedValueOnce(new AdminActionError("NETWORK"));
    const user = userEvent.setup();
    renderCategories();

    expect(await screen.findByText("Não foi possível carregar as categorias")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("3 categorias")).toBeInTheDocument();
  });
});

describe("reorder", () => {
  it("asks for the right direction and shows the order the server returns", async () => {
    mocks.moveCategory.mockImplementation(async () => {
      mocks.fetchAdminCategoryList.mockResolvedValue([FISICA, CALCULO, QUIMICA]);
    });
    const user = userEvent.setup();
    renderCategories();
    await screen.findByText("3 categorias");

    await user.click(screen.getByRole("button", { name: "Descer Calculo" }));

    expect(mocks.moveCategory).toHaveBeenCalledWith("c1", "down");
    await waitFor(() => expect(rowNames()).toEqual(["Fisica", "Calculo", "Quimica"]));
  });

  it("moves up with the up direction", async () => {
    const user = userEvent.setup();
    renderCategories();
    await screen.findByText("3 categorias");

    await user.click(screen.getByRole("button", { name: "Subir Quimica" }));

    expect(mocks.moveCategory).toHaveBeenCalledWith("c3", "up");
  });

  it("keeps the order and shows a notice when the move fails", async () => {
    mocks.moveCategory.mockRejectedValue(new AdminActionError("INTERNAL_ERROR"));
    const user = userEvent.setup();
    renderCategories();
    await screen.findByText("3 categorias");

    await user.click(screen.getByRole("button", { name: "Descer Calculo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir. A categoria continua como estava. Tente de novo.",
    );
    expect(rowNames()).toEqual(["Calculo", "Fisica", "Quimica"]);
  });

  it("keeps focus on the pressed button after the list reorders", async () => {
    mocks.moveCategory.mockImplementation(async () => {
      mocks.fetchAdminCategoryList.mockResolvedValue([FISICA, CALCULO, QUIMICA]);
    });
    const user = userEvent.setup();
    renderCategories();
    await screen.findByText("3 categorias");

    await user.click(screen.getByRole("button", { name: "Descer Calculo" }));

    await waitFor(() => expect(rowNames()[1]).toBe("Calculo"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Descer Calculo" })).toHaveFocus(),
    );
  });
});

describe("rename", () => {
  async function startRename(user: ReturnType<typeof userEvent.setup>, name: string) {
    await user.click(await screen.findByRole("button", { name: `Renomear ${name}` }));
    return screen.getByLabelText("Nome da categoria");
  }

  it("saves the new name and shows the server result", async () => {
    mocks.renameCategory.mockImplementation(async () => {
      mocks.fetchAdminCategoryList.mockResolvedValue([
        category("c1", "Matematica", 3, 0),
        FISICA,
        QUIMICA,
      ]);
    });
    const user = userEvent.setup();
    renderCategories();
    const input = await startRename(user, "Calculo");

    expect(input).toHaveFocus();
    await user.clear(input);
    await user.type(input, "Matematica");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(mocks.renameCategory).toHaveBeenCalledWith("c1", "Matematica");
    expect(await screen.findByText("Matematica")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nome da categoria")).not.toBeInTheDocument();
    expect(await screen.findByText("Categoria renomeada.")).toBeInTheDocument();
  });

  it("saves with Enter and cancels with Escape", async () => {
    const user = userEvent.setup();
    renderCategories();
    const input = await startRename(user, "Calculo");

    await user.type(input, "{Escape}");
    expect(screen.queryByLabelText("Nome da categoria")).not.toBeInTheDocument();
    expect(mocks.renameCategory).not.toHaveBeenCalled();

    const again = await startRename(user, "Calculo");
    await user.type(again, "2{Enter}");
    expect(mocks.renameCategory).toHaveBeenCalledWith("c1", "Calculo2");
  });

  it("shows the duplicate message inline and keeps the typed text", async () => {
    mocks.renameCategory.mockRejectedValue(new AdminActionError("CATEGORY_EXISTS"));
    const user = userEvent.setup();
    renderCategories();
    const input = await startRename(user, "Calculo");

    await user.clear(input);
    await user.type(input, "Fisica");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Já existe uma categoria com esse nome.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveValue("Fisica");
  });

  it("does not call the server for a name that is too short", async () => {
    const user = userEvent.setup();
    renderCategories();
    const input = await startRename(user, "Calculo");

    await user.clear(input);
    await user.type(input, "a");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(mocks.renameCategory).not.toHaveBeenCalled();
    expect(await screen.findByText("Use de 2 a 50 caracteres.")).toBeInTheDocument();
  });

  it("closes without a request when the name did not change", async () => {
    const user = userEvent.setup();
    renderCategories();
    await startRename(user, "Calculo");

    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(mocks.renameCategory).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("Nome da categoria")).not.toBeInTheDocument();
  });
});

describe("delete", () => {
  it("is blocked with a visible explanation while groups or submissions use the category", async () => {
    const user = userEvent.setup();
    renderCategories();
    await screen.findByText("3 categorias");

    const blocked = screen.getByRole("button", { name: "Excluir Calculo" });
    expect(blocked).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Em uso por 3 grupos. Não pode ser excluída.")).toBeInTheDocument();
    expect(screen.getByText("Em uso por 1 pedido. Não pode ser excluída.")).toBeInTheDocument();

    await user.click(blocked);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(mocks.deleteCategory).not.toHaveBeenCalled();
  });

  it("confirms before deleting an unused category and refreshes the list", async () => {
    mocks.deleteCategory.mockImplementation(async () => {
      mocks.fetchAdminCategoryList.mockResolvedValue([CALCULO, QUIMICA]);
    });
    const user = userEvent.setup();
    renderCategories();
    await user.click(await screen.findByRole("button", { name: "Excluir Fisica" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(mocks.deleteCategory).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Excluir" }));

    expect(mocks.deleteCategory).toHaveBeenCalledWith("c2");
    await waitFor(() => expect(rowNames()).toEqual(["Calculo", "Quimica"]));
    expect(await screen.findByText("Categoria excluída.")).toBeInTheDocument();
  });

  it("changes nothing when the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    renderCategories();
    await user.click(await screen.findByRole("button", { name: "Excluir Fisica" }));

    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancelar" }),
    );

    expect(mocks.deleteCategory).not.toHaveBeenCalled();
    expect(rowNames()).toEqual(["Calculo", "Fisica", "Quimica"]);
  });

  it("keeps the row and explains a server rejection", async () => {
    mocks.deleteCategory.mockRejectedValue(new AdminActionError("CATEGORY_IN_USE"));
    const user = userEvent.setup();
    renderCategories();
    await user.click(await screen.findByRole("button", { name: "Excluir Fisica" }));

    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Excluir" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Esta categoria está em uso por um grupo ou pedido e não pode ser excluída.",
    );
    expect(rowNames()).toEqual(["Calculo", "Fisica", "Quimica"]);
  });
});

describe("another admin removed the category", () => {
  it("replaces the failed action with a neutral notice that OK dismisses", async () => {
    mocks.moveCategory.mockImplementation(async () => {
      mocks.fetchAdminCategoryList.mockResolvedValue([CALCULO, QUIMICA]);
      throw new AdminActionError("NOT_FOUND");
    });
    const user = userEvent.setup();
    renderCategories();
    await screen.findByText("3 categorias");

    await user.click(screen.getByRole("button", { name: "Descer Fisica" }));

    expect(await screen.findByText(/já foi removida por outra pessoa/)).toBeInTheDocument();
    await waitFor(() => expect(rowNames()).toEqual(["Calculo", "Quimica"]));
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(screen.queryByText(/já foi removida por outra pessoa/)).not.toBeInTheDocument();
  });
});
