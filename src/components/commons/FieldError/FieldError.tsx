import { TriangleAlert } from "lucide-react";

interface FieldErrorProps {
  id: string;
  message: string | undefined;
}

export function FieldError({ id, message }: FieldErrorProps) {
  return (
    <div id={id} aria-live='polite'>
      {message ? (
        <p className='flex items-start gap-1.5 text-[13px] leading-4.5 text-status-danger'>
          <TriangleAlert size={16} aria-hidden='true' className='mt-px shrink-0' />
          {message}
        </p>
      ) : null}
    </div>
  );
}
