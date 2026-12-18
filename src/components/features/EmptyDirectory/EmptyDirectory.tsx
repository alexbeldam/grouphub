import { FolderOpen } from "lucide-react";
import { useTranslation } from "react-i18next";

export function EmptyDirectory() {
  const { t } = useTranslation();

  return (
    <div className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'>
      <FolderOpen size={28} aria-hidden='true' className='text-muted-foreground' />
      <h2 className='text-lg font-semibold'>{t("directory.emptyTitle")}</h2>
      <p className='max-w-prose text-sm text-muted-foreground'>{t("directory.emptyBody")}</p>
    </div>
  );
}
