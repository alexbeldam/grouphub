import { useTranslation } from "react-i18next";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { INNER_RING_CONTROL, INNER_RING_TARGET } from "@/utils/focusRing";

export function PrivacyNote() {
  const { t } = useTranslation();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type='button' className={`${INNER_RING_CONTROL} min-h-11 hover:text-foreground`}>
          <span className={`${INNER_RING_TARGET} rounded-sm underline underline-offset-4`}>
            {t("phone.privacy")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='w-[min(20rem,calc(100vw-2rem))] border-border-strong text-[13px] leading-4.5'
      >
        {t("about.privacyBody")}
      </PopoverContent>
    </Popover>
  );
}
