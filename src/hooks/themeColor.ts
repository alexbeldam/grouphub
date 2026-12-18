import { useTheme } from "next-themes";
import { useEffect } from "react";

export function useThemeColorMeta() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>("meta[name='theme-color']");
    if (!meta) {
      return;
    }

    const background = getComputedStyle(document.documentElement)
      .getPropertyValue("--background")
      .trim();
    if (!background) {
      return;
    }

    meta.content = background;
  }, [resolvedTheme]);
}
