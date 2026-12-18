import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/features/ThemeToggle/ThemeToggle";
import "@/i18n";

const TO_LIGHT = "Mudar para o tema claro";
const TO_DARK = "Mudar para o tema escuro";

class MemoryStorage implements Storage {
  private readonly entries = new Map<string, string>();

  get length() {
    return this.entries.size;
  }

  clear() {
    this.entries.clear();
  }

  getItem(key: string) {
    return this.entries.get(key) ?? null;
  }

  key(index: number) {
    return [...this.entries.keys()][index] ?? null;
  }

  removeItem(key: string) {
    this.entries.delete(key);
  }

  setItem(key: string, value: string) {
    this.entries.set(key, value);
  }
}

let storage: MemoryStorage;

function stubColorScheme(prefersLight: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: prefersLight && query.includes("light"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
    })),
  );
}

function renderToggle() {
  return render(
    <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal("localStorage", storage);
  stubColorScheme(false);
  document.documentElement.className = "";
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.className = "";
});

describe("ThemeToggle", () => {
  it("starts dark with no stored choice even when the OS prefers light", async () => {
    stubColorScheme(true);
    renderToggle();

    expect(await screen.findByRole("button", { name: TO_LIGHT })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    expect(storage.getItem("theme")).toBeNull();
  });

  it("switches dark to light, persists the choice and renames the action", async () => {
    const user = userEvent.setup();
    renderToggle();

    await user.click(await screen.findByRole("button", { name: TO_LIGHT }));

    expect(document.documentElement).toHaveClass("light");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(storage.getItem("theme")).toBe("light");
    expect(screen.getByRole("button", { name: TO_DARK })).toBeInTheDocument();
  });

  it("switches light back to dark and persists it", async () => {
    const user = userEvent.setup();
    storage.setItem("theme", "light");
    renderToggle();

    await user.click(await screen.findByRole("button", { name: TO_DARK }));

    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement).not.toHaveClass("light");
    expect(storage.getItem("theme")).toBe("dark");
    expect(screen.getByRole("button", { name: TO_LIGHT })).toBeInTheDocument();
  });

  it("is a 44px ghost icon button with a visible focus ring", async () => {
    renderToggle();

    const button = await screen.findByRole("button", { name: TO_LIGHT });

    expect(button).toHaveClass("size-11", "text-foreground", "focus-visible:outline-2");
    expect(button).not.toHaveClass("outline-none");
  });
});
