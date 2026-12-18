import { Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

interface FormNoticeProps {
  variant: "danger" | "neutral";
  children: ReactNode;
}

export function FormNotice({ variant, children }: FormNoticeProps) {
  if (variant === "danger") {
    return (
      <div
        role='alert'
        className='flex items-start gap-2 rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-[13px] text-foreground'
      >
        <TriangleAlert
          size={16}
          aria-hidden='true'
          className='mt-0.5 shrink-0 text-status-danger'
        />
        <p>{children}</p>
      </div>
    );
  }

  return (
    <div
      role='note'
      className='flex items-start gap-2 rounded-lg border border-border bg-muted p-3 text-[13px] text-foreground'
    >
      <Info size={16} aria-hidden='true' className='mt-0.5 shrink-0 text-muted-foreground' />
      <p>{children}</p>
    </div>
  );
}
