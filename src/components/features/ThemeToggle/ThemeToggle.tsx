import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useThemeColorMeta } from "@/hooks/themeColor";

export function ThemeToggle() {
  const { t } = useTranslation();
  const { resolvedTheme, setTheme } = useTheme();
  const [isMounted, setIsMounted] = useState(false);
  useThemeColorMeta();

  useEffect(() => setIsMounted(true), []);

  const isDark = !isMounted || resolvedTheme !== "light";
  const Icon = isDark ? Sun : Moon;

  return (
    <Button
      type='button'
      variant='ghost'
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={t(isDark ? "header.themeToLight" : "header.themeToDark")}
      className='size-11'
    >
      <Icon size={20} aria-hidden='true' />
    </Button>
  );
}
