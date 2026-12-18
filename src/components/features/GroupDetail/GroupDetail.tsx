import type { ComponentProps } from "react";
import {
  GroupDetailBody,
  type GroupDetailParts,
} from "@/components/features/GroupDetail/GroupDetailBody";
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
import type { Group } from "@/types/domain";

interface GroupDetailProps {
  group: Group | null;
  now: Date;
  onClose: () => void;
}

const TITLE_CLASS = "text-lg leading-6.5 font-semibold break-words text-foreground";
const DESCRIPTION_CLASS = "max-w-prose text-sm leading-5.25 text-foreground";

function CloseButton(props: ComponentProps<"button">) {
  return <Button type='button' variant='ghost' className='size-11 shrink-0' {...props} />;
}

const DIALOG_PARTS: GroupDetailParts = {
  Title: ({ children }) => <DialogTitle className={TITLE_CLASS}>{children}</DialogTitle>,
  Description: ({ children }) => (
    <DialogDescription className={DESCRIPTION_CLASS}>{children}</DialogDescription>
  ),
  Close: ({ children }) => (
    <DialogClose asChild>
      <CloseButton>{children}</CloseButton>
    </DialogClose>
  ),
};

const DRAWER_PARTS: GroupDetailParts = {
  Title: ({ children }) => <DrawerTitle className={TITLE_CLASS}>{children}</DrawerTitle>,
  Description: ({ children }) => (
    <DrawerDescription className={DESCRIPTION_CLASS}>{children}</DrawerDescription>
  ),
  Close: ({ children }) => (
    <DrawerClose asChild>
      <CloseButton>{children}</CloseButton>
    </DrawerClose>
  ),
};

export function GroupDetail({ group, now, onClose }: GroupDetailProps) {
  const isWide = useMediaQuery("(min-width: 640px)");
  const onOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };
  const focusHandlers = useRestoreFocus();
  const describedBy = group?.description ? undefined : { "aria-describedby": undefined };

  if (isWide) {
    return (
      <Dialog open={group !== null} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className='flex max-h-[calc(100dvh-2rem)] flex-col gap-0 rounded-2xl border border-border bg-card p-0 sm:max-w-120'
          {...focusHandlers}
          {...describedBy}
        >
          {group && <GroupDetailBody key={group.id} group={group} now={now} parts={DIALOG_PARTS} />}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={group !== null} onOpenChange={onOpenChange}>
      <DrawerContent
        className='max-h-[88%] border-border bg-card'
        {...focusHandlers}
        {...describedBy}
      >
        {group && <GroupDetailBody key={group.id} group={group} now={now} parts={DRAWER_PARTS} />}
      </DrawerContent>
    </Drawer>
  );
}
