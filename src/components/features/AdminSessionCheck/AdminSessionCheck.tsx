import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AdminSessionCheck() {
  const { t } = useTranslation();

  return (
    <div
      role='status'
      className='flex min-h-dvh flex-col items-center justify-center gap-3 text-muted-foreground'
    >
      <LoaderCircle
        size={28}
        aria-hidden='true'
        className='animate-spin motion-reduce:animate-none'
      />
      <p>{t("admin.checkingSession")}</p>
    </div>
  );
}
