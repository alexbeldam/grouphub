import { Copy, Send } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { siteAddress, whatsappShareUrl } from "@/utils/memberMessage";

export function MemberStep() {
  const { t } = useTranslation();
  const boxRef = useRef<HTMLParagraphElement>(null);
  const message = t("member.message", {
    url: siteAddress(window.location.origin, import.meta.env.BASE_URL),
  });

  const share = () => {
    window.open(whatsappShareUrl(message), "_blank", "noopener,noreferrer");
  };

  const selectMessage = () => {
    const box = boxRef.current;
    if (!box) {
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(box);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const copy = async () => {
    if (!navigator.clipboard) {
      selectMessage();
      toast.info(t("member.copyFallback"));
      return;
    }
    await navigator.clipboard.writeText(message);
    toast.success(t("member.copied"));
  };

  return (
    <>
      <div className='space-y-1.5'>
        <span id='member-message-label' className='text-sm font-medium'>
          {t("member.messageLabel")}
        </span>
        <p
          ref={boxRef}
          tabIndex={0}
          aria-labelledby='member-message-label'
          className='max-w-prose rounded-lg border border-border bg-muted p-3 text-sm leading-5.25 select-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
        >
          {message}
        </p>
      </div>
      <div className='flex flex-col gap-2'>
        <Button type='button' onClick={share} className='h-11 gap-2 font-semibold'>
          <Send size={16} aria-hidden='true' />
          {t("member.share")}
        </Button>
        <Button
          type='button'
          variant='outline'
          onClick={() => void copy()}
          className='h-11 gap-2 font-semibold'
        >
          <Copy size={16} aria-hidden='true' />
          {t("member.copy")}
        </Button>
      </div>
      <p className='text-[13px] text-muted-foreground'>{t("member.footnote")}</p>
    </>
  );
}
