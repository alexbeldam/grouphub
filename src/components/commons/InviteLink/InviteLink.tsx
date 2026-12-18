import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { GroupKind } from "@/types/domain";
import { INNER_RING_CONTROL, INNER_RING_TARGET } from "@/utils/focusRing";
import { inviteUrlFor } from "../../../../supabase/functions/_shared/invite-code.ts";

interface InviteLinkProps {
  kind: GroupKind;
  code: string;
}

export function InviteLink({ kind, code }: InviteLinkProps) {
  const { t } = useTranslation();

  return (
    <a
      href={inviteUrlFor(kind, code)}
      target='_blank'
      rel='noopener noreferrer'
      aria-label={t("admin.reports.testInvite", { code })}
      className={`${INNER_RING_CONTROL} inline-flex min-h-11 items-center gap-2`}
    >
      <span
        className={`${INNER_RING_TARGET} rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px] leading-4.5 break-all hover:bg-secondary`}
      >
        {code}
      </span>
      <ExternalLink size={14} aria-hidden='true' />
    </a>
  );
}
