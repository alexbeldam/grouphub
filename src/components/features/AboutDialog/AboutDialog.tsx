import { X } from "lucide-react";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import { useTranslation } from "react-i18next";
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

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

interface ChildrenProps {
  children: ReactNode;
}

interface AboutParts {
  Title: ComponentType<ChildrenProps>;
  Description: ComponentType<ChildrenProps>;
  Close: ComponentType<ChildrenProps>;
}

const RULE_KEYS = [
  "onlyWhatsapp",
  "noPrivateProfit",
  "zeroTolerance",
  "checkExisting",
  "noFalse",
] as const;

const TITLE_CLASS = "text-lg leading-6.5 font-semibold text-foreground";
const HEADING_CLASS = "text-sm font-semibold text-foreground";
const TEXT_CLASS = "max-w-prose text-sm leading-5.25 text-foreground";

function CloseButton(props: ComponentProps<"button">) {
  return <Button type='button' variant='ghost' className='size-11 shrink-0' {...props} />;
}

const DIALOG_PARTS: AboutParts = {
  Title: ({ children }) => <DialogTitle className={TITLE_CLASS}>{children}</DialogTitle>,
  Description: ({ children }) => (
    <DialogDescription className='sr-only'>{children}</DialogDescription>
  ),
  Close: ({ children }) => (
    <DialogClose asChild>
      <CloseButton>{children}</CloseButton>
    </DialogClose>
  ),
};

const DRAWER_PARTS: AboutParts = {
  Title: ({ children }) => <DrawerTitle className={TITLE_CLASS}>{children}</DrawerTitle>,
  Description: ({ children }) => (
    <DrawerDescription className='sr-only'>{children}</DrawerDescription>
  ),
  Close: ({ children }) => (
    <DrawerClose asChild>
      <CloseButton>{children}</CloseButton>
    </DrawerClose>
  ),
};

function AboutBody({ parts }: { parts: AboutParts }) {
  const { Title, Description, Close } = parts;
  const { t } = useTranslation();
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL;

  return (
    <div className='flex flex-col gap-5 overflow-y-auto p-4 sm:p-5'>
      <div className='flex items-start justify-between gap-2'>
        <Title>{t("about.title")}</Title>
        <Close>
          <X size={20} aria-hidden='true' />
          <span className='sr-only'>{t("about.close")}</span>
        </Close>
      </div>
      <Description>{t("about.description")}</Description>

      <section className='space-y-1.5'>
        <h3 className={HEADING_CLASS}>{t("about.aboutHeading")}</h3>
        <p className={TEXT_CLASS}>{t("about.aboutBody")}</p>
      </section>

      <section className='space-y-1.5'>
        <h3 className={HEADING_CLASS}>{t("about.disclaimerHeading")}</h3>
        <p className={TEXT_CLASS}>{t("about.disclaimerBody")}</p>
      </section>

      <section className='space-y-1.5'>
        <h3 className={HEADING_CLASS}>{t("about.editorialHeading")}</h3>
        <p className={TEXT_CLASS}>{t("about.editorialBody")}</p>
      </section>

      <section className='space-y-1.5'>
        <h3 className={HEADING_CLASS}>{t("about.rulesHeading")}</h3>
        <ul className='list-disc space-y-1 pl-5'>
          {RULE_KEYS.map((key) => (
            <li key={key} className={TEXT_CLASS}>
              {t(`about.rules.${key}`)}
            </li>
          ))}
        </ul>
      </section>

      <section className='space-y-1.5'>
        <h3 className={HEADING_CLASS}>{t("about.privacyHeading")}</h3>
        <p className={TEXT_CLASS}>{t("about.privacyBody")}</p>
        <p className={TEXT_CLASS}>
          {t("about.privacyContact")}{" "}
          <a
            href={`mailto:${contactEmail}`}
            className='inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
          >
            {contactEmail}
          </a>
          .
        </p>
      </section>
    </div>
  );
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const isWide = useMediaQuery("(min-width: 640px)");
  const focusHandlers = useRestoreFocus();
  const onOpenChange = (next: boolean) => {
    if (!next) {
      onClose();
    }
  };

  if (isWide) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className='flex max-h-[calc(100dvh-2rem)] flex-col gap-0 rounded-2xl border border-border bg-card p-0 sm:max-w-120'
          {...focusHandlers}
        >
          <AboutBody parts={DIALOG_PARTS} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className='max-h-[88%] border-border bg-card' {...focusHandlers}>
        <AboutBody parts={DRAWER_PARTS} />
      </DrawerContent>
    </Drawer>
  );
}
