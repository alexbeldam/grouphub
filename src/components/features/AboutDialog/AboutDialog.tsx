import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  ResponsiveModal,
  type ModalParts,
} from "@/components/features/ResponsiveModal/ResponsiveModal";
import { INNER_RING_CONTROL, INNER_RING_TARGET } from "@/utils/focusRing";

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

const RULE_KEYS = [
  "onlyWhatsapp",
  "noPrivateProfit",
  "zeroTolerance",
  "checkExisting",
  "noFalse",
] as const;

const HEADING_CLASS = "text-sm font-semibold text-foreground";
const TEXT_CLASS = "max-w-prose text-sm leading-5.25 text-foreground";

function AboutBody({ parts }: { parts: ModalParts }) {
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
      <Description className='sr-only'>{t("about.description")}</Description>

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
            className={`${INNER_RING_CONTROL} inline-flex min-h-11 items-center`}
          >
            <span className={`${INNER_RING_TARGET} rounded-sm underline underline-offset-4`}>
              {contactEmail}
            </span>
          </a>
          .
        </p>
      </section>
    </div>
  );
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const onOpenChange = (next: boolean) => {
    if (!next) {
      onClose();
    }
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      {(parts) => <AboutBody parts={parts} />}
    </ResponsiveModal>
  );
}
