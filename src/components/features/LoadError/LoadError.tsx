import { RotateCcw, WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface LoadErrorProps {
  onRetry: () => void;
}

export function LoadError({ onRetry }: LoadErrorProps) {
  const { t } = useTranslation();

  return (
    <div
      role='alert'
      className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'
    >
      <WifiOff size={28} aria-hidden='true' className='text-muted-foreground' />
      <p className='text-lg font-semibold'>{t("directory.errorTitle")}</p>
      <p className='max-w-prose text-sm text-muted-foreground'>{t("directory.errorBody")}</p>
      <Button type='button' onClick={onRetry} className='h-11 gap-2 px-4.5 font-semibold'>
        <RotateCcw size={16} aria-hidden='true' />
        {t("directory.retry")}
      </Button>
    </div>
  );
}
