import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CategoryList } from "@/components/features/CategoryList/CategoryList";
import { groupByCategory } from "@/utils/groupByCategory";
import { makeCategory, makeGroup } from "@/utils/testFactories";
import type { Group } from "@/types/domain";
import "@/i18n";

const NOW = new Date("2026-06-10T12:00:00.000Z");

const exatas = makeCategory({ id: "exatas", name: "Exatas", sort_order: 2 });
const artes = makeCategory({ id: "artes", name: "Artes", sort_order: 1 });

const groups: Group[] = [
  makeGroup({ id: "g1", name: "Zeta", categories: exatas, category_id: "exatas" }),
  makeGroup({
    id: "g2",
    name: "Beta",
    is_official: true,
    categories: exatas,
    category_id: "exatas",
  }),
  makeGroup({ id: "g3", name: "Pintura", categories: artes, category_id: "artes" }),
];

function renderList(openIds: string[] = [], onOpenChange = vi.fn(), onSelect = vi.fn()) {
  render(
    <CategoryList
      categories={groupByCategory(groups)}
      openIds={openIds}
      onOpenChange={onOpenChange}
      now={NOW}
      onSelect={onSelect}
    />,
  );
  return { onOpenChange, onSelect };
}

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

describe("CategoryList columns", () => {
  const makeGroupsFor = (names: string[]) =>
    names.map((name, index) =>
      makeGroup({
        id: name,
        name: `Grupo ${name}`,
        categories: makeCategory({ id: name, name: `Cat ${name}`, sort_order: index }),
        category_id: name,
      }),
    );
  const four = makeGroupsFor(["A", "B", "C", "D"]);
  const five = makeGroupsFor(["A", "B", "C", "D", "E"]);

  function renderFour() {
    return render(
      <CategoryList
        categories={groupByCategory(four)}
        openIds={[]}
        onOpenChange={vi.fn()}
        now={NOW}
        onSelect={vi.fn()}
      />,
    );
  }

  function columnHeaders(container: HTMLElement) {
    return Array.from(container.querySelectorAll("[data-column]")).map((column) =>
      within(column as HTMLElement)
        .getAllByRole("button")
        .map((button) => button.textContent),
    );
  }

  it("uses one column below 768px", () => {
    stubViewport(false);
    const { container } = renderFour();

    expect(columnHeaders(container)).toEqual([
      ["Cat A (1)", "Cat B (1)", "Cat C (1)", "Cat D (1)"],
    ]);
  });

  it("splits categories into two contiguous independent columns from 768px", () => {
    stubViewport(true);
    const { container } = renderFour();

    expect(columnHeaders(container)).toEqual([
      ["Cat A (1)", "Cat B (1)"],
      ["Cat C (1)", "Cat D (1)"],
    ]);
  });

  it("gives the first column the extra category when the count is odd", () => {
    stubViewport(true);
    const { container } = render(
      <CategoryList
        categories={groupByCategory(five)}
        openIds={[]}
        onOpenChange={vi.fn()}
        now={NOW}
        onSelect={vi.fn()}
      />,
    );

    expect(columnHeaders(container)).toEqual([
      ["Cat A (1)", "Cat B (1)", "Cat C (1)"],
      ["Cat D (1)", "Cat E (1)"],
    ]);
  });

  it("keeps the document order identical to the sort order", () => {
    stubViewport(true);
    const { container } = renderFour();

    const headers = Array.from(container.querySelectorAll("button")).map(
      (button) => button.textContent,
    );
    expect(headers).toEqual(["Cat A (1)", "Cat B (1)", "Cat C (1)", "Cat D (1)"]);
  });

  it("lays the columns out side by side, overriding the accordion's column direction", () => {
    stubViewport(true);
    const { container } = renderFour();

    const root = container.querySelector("[data-column]")?.parentElement;
    expect(root).toHaveClass("flex-row");
  });
});

describe("CategoryList", () => {
  it("shows headers with counts ordered by sort_order", () => {
    renderList();

    const headers = screen.getAllByRole("button").map((button) => button.textContent);
    expect(headers).toEqual(["Artes (1)", "Exatas (2)"]);
  });

  it("gives each header a pluralized accessible name", () => {
    renderList();

    expect(screen.getByRole("button", { name: "Artes, 1 grupo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exatas, 2 grupos" })).toBeInTheDocument();
  });

  it("keeps every category collapsed when nothing is open", () => {
    renderList();

    for (const header of screen.getAllByRole("button")) {
      expect(header).toHaveAttribute("aria-expanded", "false");
    }
    expect(screen.queryByText("Pintura")).not.toBeInTheDocument();
  });

  it("lists official groups first inside an open category", () => {
    renderList(["exatas"]);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining("Beta"),
      expect.stringContaining("Zeta"),
    ]);
  });

  it("allows several categories open at once", () => {
    renderList(["exatas", "artes"]);

    expect(screen.getAllByRole("list")).toHaveLength(2);
  });

  it("requests the new open set when a header is activated", async () => {
    const { onOpenChange } = renderList(["exatas"]);

    await userEvent.click(screen.getByRole("button", { name: "Artes, 1 grupo" }));

    expect(onOpenChange).toHaveBeenCalledWith(["exatas", "artes"]);
  });

  it("forwards card selection", async () => {
    const { onSelect } = renderList(["artes"]);

    await userEvent.click(screen.getByRole("button", { name: /Pintura/ }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "g3" }));
  });
});
