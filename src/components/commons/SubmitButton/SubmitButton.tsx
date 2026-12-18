import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

interface SubmitButtonProps extends Omit<ComponentProps<typeof Button>, "variant" | "type"> {
  pending: boolean;
}

export function SubmitButton({
  pending,
  children,
  className,
  disabled,
  ...props
}: SubmitButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      type='submit'
      disabled={pending || disabled}
      aria-busy={pending}
      className={cn("h-11 w-full gap-2 px-4.5 font-semibold", className)}
      {...props}
    >
      {pending ? (
        <>
          <LoaderCircle
            size={16}
            aria-hidden='true'
            className='animate-spin motion-reduce:animate-none'
          />
          {t("form.sending")}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
