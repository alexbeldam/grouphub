import { useEffect } from "react";

function syncThemeColorMeta() {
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
}

export function useThemeColorMeta() {
  useEffect(() => {
    syncThemeColorMeta();

    const observer = new MutationObserver(syncThemeColorMeta);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => observer.disconnect();
  }, []);
}
