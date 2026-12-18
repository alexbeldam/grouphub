import { render, waitFor } from "@testing-library/react";
import { ThemeProvider, useTheme } from "next-themes";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useThemeColorMeta } from "@/hooks/themeColor";

const DARK_BACKGROUND = "#0f0f11";
const LIGHT_BACKGROUND = "#fafafa";

let setTheme: (theme: string) => void;

function Probe() {
  useThemeColorMeta();
  setTheme = useTheme().setTheme;
  return null;
}

function themeColorMeta() {
  return document.querySelector<HTMLMetaElement>("meta[name='theme-color']");
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }));
  document.head.innerHTML = "<meta name='theme-color' content='#000000'>";
  document.documentElement.className = "";
  document.documentElement.style.setProperty("--background", DARK_BACKGROUND);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
  document.documentElement.removeAttribute("style");
  document.documentElement.className = "";
});

describe("useThemeColorMeta", () => {
  it("writes the active background token to the theme-color meta", () => {
    render(
      <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
        <Probe />
      </ThemeProvider>,
    );

    expect(themeColorMeta()).toHaveAttribute("content", DARK_BACKGROUND);
  });

  it("follows the theme when it changes", async () => {
    render(
      <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
        <Probe />
      </ThemeProvider>,
    );

    act(() => {
      document.documentElement.style.setProperty("--background", LIGHT_BACKGROUND);
      setTheme("light");
    });

    await waitFor(() => {
      expect(themeColorMeta()).toHaveAttribute("content", LIGHT_BACKGROUND);
    });
  });

  it("reads the background after the theme class has been applied", async () => {
    const observer = new MutationObserver(() => {
      const background = document.documentElement.classList.contains("light")
        ? LIGHT_BACKGROUND
        : DARK_BACKGROUND;
      document.documentElement.style.setProperty("--background", background);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    render(
      <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
        <Probe />
      </ThemeProvider>,
    );

    act(() => {
      setTheme("light");
    });

    await waitFor(() => {
      expect(themeColorMeta()).toHaveAttribute("content", LIGHT_BACKGROUND);
    });
    observer.disconnect();
  });

  it("leaves the page alone when there is no theme-color meta", () => {
    document.head.innerHTML = "";

    render(
      <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
        <Probe />
      </ThemeProvider>,
    );

    expect(themeColorMeta()).toBeNull();
  });
});
