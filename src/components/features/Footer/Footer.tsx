import { Trans, useTranslation } from "react-i18next";
import { GithubIcon } from "@/components/commons/GithubIcon/GithubIcon";

const linkClass =
  "inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const disabledLinkClass = "cursor-not-allowed opacity-50";
const creditLinkClass =
  "inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const AUTHOR_URL = "https://github.com/alexbeldam";
const REPOSITORY_URL = "https://github.com/alexbeldam/grouphub";

interface DisabledLinkProps {
  label: string;
  hint: string;
}

function DisabledLink({ label, hint }: DisabledLinkProps) {
  return (
    <a role='link' aria-disabled='true' className={`${linkClass} ${disabledLinkClass}`}>
      {label} <span className='ml-1 no-underline'>({hint})</span>
    </a>
  );
}

interface FooterProps {
  onOpenAbout: () => void;
  onSuggest?: () => void;
}

export function Footer({ onOpenAbout, onSuggest }: FooterProps) {
  const { t } = useTranslation();
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL;

  return (
    <footer className='mt-8 space-y-1 border-t border-border px-4 pt-5 pb-7 md:px-6'>
      <nav aria-label={t("footer.navLabel")} className='flex flex-wrap gap-x-6 gap-y-1'>
        <button
          type='button'
          onClick={onOpenAbout}
          className={`${linkClass} hover:text-foreground`}
        >
          {t("footer.about")}
        </button>
        {onSuggest ? (
          <button
            type='button'
            onClick={onSuggest}
            className={`${linkClass} hover:text-foreground`}
          >
            {t("footer.suggest")}
          </button>
        ) : (
          <DisabledLink label={t("footer.suggest")} hint={t("footer.comingSoon")} />
        )}
        <DisabledLink label={t("footer.request")} hint={t("footer.comingSoon")} />
        <a href={`mailto:${contactEmail}`} className={`${linkClass} hover:text-foreground`}>
          {contactEmail}
        </a>
      </nav>
      <p className='text-xs text-muted-foreground'>{t("footer.disclaimer")}</p>
      <p className='flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground'>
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
