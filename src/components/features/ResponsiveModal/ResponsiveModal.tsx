import type { ComponentProps, ComponentType, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/mediaQuery";
import { useRestoreFocus } from "@/hooks/restoreFocus";
import { cn } from "@/utils/cn";

interface ChildrenProps {
  children: ReactNode;
}

interface DescriptionProps extends ChildrenProps {
  className?: string;
}

export interface ModalParts {
  Title: ComponentType<ChildrenProps>;
  Description: ComponentType<DescriptionProps>;
  Close: ComponentType<ChildrenProps>;
}

interface ResponsiveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasDescription?: boolean;
  children: (parts: ModalParts) => ReactNode;
}

const TITLE_CLASS = "text-lg leading-6.5 font-semibold wrap-break-word text-foreground";
const DESCRIPTION_CLASS = "max-w-prose text-sm leading-5.25 text-foreground";

function CloseButton(props: ComponentProps<"button">) {
  return <Button type='button' variant='ghost' className='size-11 shrink-0' {...props} />;
}

const DIALOG_PARTS: ModalParts = {
  Title: ({ children }) => <DialogTitle className={TITLE_CLASS}>{children}</DialogTitle>,
  Description: ({ children, className }) => (
    <DialogDescription className={cn(DESCRIPTION_CLASS, className)}>{children}</DialogDescription>
  ),
  Close: ({ children }) => (
    <DialogClose asChild>
      <CloseButton>{children}</CloseButton>
    </DialogClose>
  ),
};

const DRAWER_PARTS: ModalParts = {
  Title: ({ children }) => <DrawerTitle className={TITLE_CLASS}>{children}</DrawerTitle>,
  Description: ({ children, className }) => (
    <DrawerDescription className={cn(DESCRIPTION_CLASS, className)}>{children}</DrawerDescription>
  ),
  Close: ({ children }) => (
    <DrawerClose asChild>
      <CloseButton>{children}</CloseButton>
    </DrawerClose>
  ),
};

export function ResponsiveModal({
  open,
  onOpenChange,
  hasDescription = true,
  children,
}: ResponsiveModalProps) {
  const isWide = useMediaQuery("(min-width: 640px)");
  const focusHandlers = useRestoreFocus();
  const describedBy = hasDescription ? undefined : { "aria-describedby": undefined };

  if (isWide) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className='flex max-h-[calc(100dvh-2rem)] flex-col gap-0 rounded-2xl border border-border bg-card p-0 sm:max-w-120'
          {...focusHandlers}
          {...describedBy}
        >
          {children(DIALOG_PARTS)}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className='max-h-[88%] border-border bg-card'
        {...focusHandlers}
        {...describedBy}
      >
        {children(DRAWER_PARTS)}
      </DrawerContent>
    </Drawer>
  );
}
