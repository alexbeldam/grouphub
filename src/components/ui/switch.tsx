import * as React from "react";
import { Check } from "lucide-react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { cn } from "@/utils/cn";

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot='switch'
      className={cn(
        "peer relative inline-flex h-6.5 w-11 shrink-0 items-center rounded-full border-[1.5px] border-border-strong bg-secondary px-0.5 transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-checked:border-primary data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot='switch-thumb'
        className='pointer-events-none flex size-4.75 items-center justify-center rounded-full bg-muted-foreground text-primary transition-transform data-checked:translate-x-4.5 data-checked:bg-primary-foreground motion-reduce:transition-none'
      >
        <Check size={12} aria-hidden='true' className='hidden in-data-checked:block' />
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
}

export { Switch };
