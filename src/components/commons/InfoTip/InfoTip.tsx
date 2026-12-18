import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { INNER_RING_CONTROL, INNER_RING_TARGET } from "@/utils/focusRing";

interface InfoTipProps {
  term: string;
  children: ReactNode;
}

export function InfoTip({ term, children }: InfoTipProps) {
  const { t } = useTranslation();

  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("tips.infoLabel", { term })}
        className={`group/tip ${INNER_RING_CONTROL} -mx-3 -my-2.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full`}
      >
        <span
          className={`${INNER_RING_TARGET} flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors group-hover/tip:bg-muted group-hover/tip:text-foreground motion-reduce:transition-none`}
        >
          <Info size={16} aria-hidden='true' />
        </span>
      </PopoverTrigger>
      <PopoverContent className='w-fit max-w-[min(300px,calc(100vw-2rem))] rounded-lg border border-border-strong p-3 text-[13px] leading-4.5'>
        {children}
      </PopoverContent>
    </Popover>
  );
}
