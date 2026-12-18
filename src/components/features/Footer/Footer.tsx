import { Trans, useTranslation } from "react-i18next";
import { GithubIcon } from "@/components/commons/GithubIcon/GithubIcon";
import { INNER_RING_CONTROL, INNER_RING_TARGET } from "@/utils/focusRing";

const linkClass = `${INNER_RING_CONTROL} inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground`;
const linkTextClass = `${INNER_RING_TARGET} rounded-sm underline underline-offset-4`;
const creditLinkClass =
  "relative rounded-sm font-medium text-foreground underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-[14.5px] before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const AUTHOR_URL = "https://github.com/alexbeldam";
const REPOSITORY_URL = "https://github.com/alexbeldam/ufmgrupos";

interface FooterProps {
  onOpenAbout: () => void;
  onSuggest: () => void;
  onRequest: () => void;
}

export function Footer({ onOpenAbout, onSuggest, onRequest }: FooterProps) {
  const { t } = useTranslation();
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL;

  return (
    <footer className='mt-8 space-y-1 border-t border-border px-4 pt-5 pb-7 md:px-6'>
      <nav aria-label={t("footer.navLabel")} className='flex flex-wrap gap-x-6 gap-y-1'>
        <button type='button' onClick={onOpenAbout} className={linkClass}>
          <span className={linkTextClass}>{t("footer.about")}</span>
        </button>
        <button type='button' onClick={onSuggest} className={linkClass}>
          <span className={linkTextClass}>{t("footer.suggest")}</span>
        </button>
        <button type='button' onClick={onRequest} className={linkClass}>
          <span className={linkTextClass}>{t("footer.request")}</span>
        </button>
        <a href={`mailto:${contactEmail}`} className={linkClass}>
          <span className={`${linkTextClass} break-all`}>{contactEmail}</span>
        </a>
      </nav>
      <p className='text-xs text-muted-foreground'>{t("footer.disclaimer")}</p>
      <p className='flex items-center gap-x-1.5 text-xs text-muted-foreground'>
        <GithubIcon className='size-4 shrink-0' />
        <span>
          <Trans
            i18nKey='footer.credit'
            components={{
              author: (
                <a
                  href={AUTHOR_URL}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={creditLinkClass}
                />
              ),
              repo: (
                <a
                  href={REPOSITORY_URL}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={creditLinkClass}
                />
              ),
            }}
          />
        </span>
      </p>
    </footer>
  );
}
