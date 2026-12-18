import { Info, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface StaleNoticeProps {
  onRetry: () => void;
}

export function StaleNotice({ onRetry }: StaleNoticeProps) {
  const { t } = useTranslation();

  return (
    <div
      role='status'
      className='flex flex-col gap-3 rounded-lg border border-border bg-muted p-3 text-[13px] sm:flex-row sm:items-center'
    >
      <div className='flex min-w-0 flex-1 items-start gap-2'>
        <Info size={16} aria-hidden='true' className='mt-0.5 shrink-0 text-muted-foreground' />
        <p>{t("directory.stale")}</p>
      </div>
      <Button
        type='button'
        variant='outline'
        onClick={onRetry}
        className='h-11 w-full gap-2 border-border-strong px-4.5 font-semibold sm:w-auto'
      >
        <RotateCcw size={16} aria-hidden='true' />
        {t("directory.retry")}
      </Button>
    </div>
  );
}
