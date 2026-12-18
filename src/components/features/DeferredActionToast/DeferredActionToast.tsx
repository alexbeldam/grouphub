import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/reducedMotion";

const TICK_MS = 1000;

interface DeferredActionToastProps {
  message: string;
  durationMs: number;
  onUndo: () => void;
}

function useSecondsLeft(durationMs: number): number {
  const [deadline] = useState(() => Date.now() + durationMs);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(durationMs / TICK_MS));

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / TICK_MS)));
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [deadline]);

  return secondsLeft;
}

export function DeferredActionToast({ message, durationMs, onUndo }: DeferredActionToastProps) {
  const { t } = useTranslation();
  const secondsLeft = useSecondsLeft(durationMs);
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div role='status' className='flex w-full items-center gap-2.5'>
      <CircleCheck size={18} aria-hidden='true' className='shrink-0 text-status-success' />
      <p className='min-w-0 flex-1'>{message}</p>
      <span aria-hidden='true' className='text-[13px] text-muted-foreground tabular-nums'>
        {t("admin.undo.seconds", { seconds: secondsLeft })}
      </span>
      <Button
        type='button'
        variant='accent'
        className='min-h-11 px-3 font-semibold'
        onClick={onUndo}
      >
        {t("admin.undo.action")}
      </Button>
      {prefersReducedMotion ? null : (
        <span
          data-testid='undo-progress'
          aria-hidden='true'
          style={{ animationDuration: `${durationMs}ms` }}
          className='absolute inset-x-0 bottom-0 h-0.75 animate-undo-countdown bg-ring'
        />
      )}
    </div>
  );
}
