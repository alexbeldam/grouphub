import { CircleCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface ThankYouProps {
  title: string;
  body: string;
  onClose: () => void;
}

export function ThankYou({ title, body, onClose }: ThankYouProps) {
  const { t } = useTranslation();

  return (
    <div className='flex flex-col items-center gap-4 py-2 text-center'>
      <div className='flex size-12 items-center justify-center rounded-full bg-status-success/14 text-status-success'>
        <CircleCheck size={28} aria-hidden='true' />
      </div>
      <h2 className='text-lg font-semibold'>{title}</h2>
      <p className='max-w-prose text-sm leading-5.25 text-muted-foreground'>{body}</p>
      <Button type='button' onClick={onClose} className='h-11 w-full px-4.5 font-semibold'>
        {t("form.close")}
      </Button>
    </div>
  );
}
