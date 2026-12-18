import { CircleCheck, Info } from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const TOAST_CLASS =
  "flex w-[min(356px,calc(100vw-32px))] items-center gap-2.5 rounded-lg border border-border-strong bg-popover px-3.5 py-3 text-sm text-popover-foreground";

function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position='bottom-center'
      duration={4000}
      closeButton={false}
      icons={{
        success: <CircleCheck size={18} aria-hidden='true' className='text-status-success' />,
        info: <Info size={18} aria-hidden='true' className='text-status-danger' />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: { toast: TOAST_CLASS },
      }}
      {...props}
    />
  );
}

export { Toaster };
