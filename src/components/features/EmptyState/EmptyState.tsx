import { Plus, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  onSuggest?: () => void;
}

export function EmptyState({ onSuggest }: EmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'>
      <Search size={28} aria-hidden='true' className='text-muted-foreground' />
      <h2 className='text-lg font-semibold'>{t("empty.title")}</h2>
      <p className='max-w-prose text-sm text-muted-foreground'>{t("empty.body")}</p>
      <Button
        type='button'
        variant='secondary'
        disabled={!onSuggest}
        onClick={onSuggest}
        className='h-11 gap-2 px-4.5 font-semibold'
      >
        <Plus size={16} aria-hidden='true' />
        {t("empty.suggest")}
        {!onSuggest && <span className='font-normal'>({t("empty.comingSoon")})</span>}
      </Button>
    </div>
  );
}
