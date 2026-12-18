import { Info, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ThemeToggle } from "@/components/features/ThemeToggle/ThemeToggle";
import { Button } from "@/components/ui/button";

interface PageHeaderProps {
  onOpenAbout: () => void;
  onSuggest?: () => void;
}

export function PageHeader({ onOpenAbout, onSuggest }: PageHeaderProps) {
  const { t } = useTranslation();
  const suggestLabel = onSuggest
    ? t("header.suggestAria")
    : `${t("header.suggestAria")} (${t("header.comingSoon")})`;

  return (
    <header className='space-y-1 px-4 pt-3 pb-2 md:px-6'>
      <div className='@container'>
        <div className='flex min-h-11 items-center gap-2'>
          <h1 className='mr-auto text-xl font-semibold whitespace-nowrap'>
            {t("app.nameStart")}
            <span className='text-primary'>{t("app.nameAccent")}</span>
          </h1>
          <Button
            type='button'
            disabled={!onSuggest}
            onClick={onSuggest}
            aria-label={suggestLabel}
            className='h-11 gap-1.5 rounded-full pr-3.5 pl-3'
          >
            <Plus size={16} aria-hidden='true' />
            <span className='@max-[350px]:hidden'>{t("header.suggest")}</span>
            <span className='hidden @max-[350px]:inline'>{t("header.suggestShort")}</span>
            {!onSuggest && <span className='sr-only'>{t("header.comingSoon")}</span>}
          </Button>
          <ThemeToggle />
          <Button type='button' variant='ghost' onClick={onOpenAbout} className='size-11'>
            <Info size={20} aria-hidden='true' />
            <span className='sr-only'>{t("header.about")}</span>
          </Button>
        </div>
      </div>
      <p className='line-clamp-2 max-w-[60ch] text-[13px] leading-4.5 text-muted-foreground'>
        {t("header.subtitle")}
      </p>
    </header>
  );
}
