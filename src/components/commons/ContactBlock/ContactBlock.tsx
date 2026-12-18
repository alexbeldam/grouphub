import { MessageCircle, ShieldCheck, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { INNER_RING_CONTROL, INNER_RING_TARGET } from "@/utils/focusRing";
import { formatPhoneForReading, numberWithoutNinthDigit } from "@/utils/phone";

interface ContactBlockProps {
  label: string;
  phone: string;
  isConsented: boolean;
}

function chatUrl(digits: string): string {
  return `https://wa.me/${digits}`;
}

export function ContactBlock({ label, phone, isConsented }: ContactBlockProps) {
  const { t } = useTranslation();
  const digitsWithoutNinth = numberWithoutNinthDigit(phone);

  return (
    <div className='flex flex-col gap-2 rounded-lg border border-border bg-muted p-3'>
      <p className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
        <User size={14} aria-hidden='true' />
        {label}
      </p>
      <p className='text-[15px] font-medium whitespace-nowrap tabular-nums'>
        {formatPhoneForReading(phone)}
      </p>
      <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
        <Button asChild variant='outline' className='min-h-11 px-3'>
          <a href={chatUrl(phone.replace("+", ""))} target='_blank' rel='noopener noreferrer'>
            <MessageCircle size={18} aria-hidden='true' />
            {t("admin.contact.openChat")}
          </a>
        </Button>
        {digitsWithoutNinth ? (
          <a
            href={chatUrl(digitsWithoutNinth)}
            target='_blank'
            rel='noopener noreferrer'
            className={`${INNER_RING_CONTROL} inline-flex min-h-11 items-center text-[13px] text-muted-foreground hover:text-foreground`}
          >
            <span className={`${INNER_RING_TARGET} rounded-sm underline underline-offset-4`}>
              {t("admin.contact.tryWithoutNine")}
            </span>
          </a>
        ) : null}
      </div>
      {isConsented ? (
        <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>
          <ShieldCheck size={14} aria-hidden='true' />
          {t("admin.contact.consented")}
        </p>
      ) : null}
    </div>
  );
}
