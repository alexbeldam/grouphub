import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

interface RulesCalloutProps {
  showHelpRow?: boolean;
}

export function RulesCallout({ showHelpRow = false }: RulesCalloutProps) {
  const { t } = useTranslation();
  const rows = [
    t("suggest.rules.onlyWhatsapp"),
    ...(showHelpRow ? [t("suggest.rules.help")] : []),
    t("suggest.rules.checkExisting"),
  ];

  return (
    <ul className='space-y-1.5 rounded-lg border border-border bg-muted p-3 text-[13px] leading-4.5'>
      {rows.map((row) => (
        <li key={row} className='flex items-start gap-2'>
          <Check size={16} aria-hidden='true' className='mt-0.5 shrink-0 text-muted-foreground' />
          <span>{row}</span>
        </li>
      ))}
    </ul>
  );
}
