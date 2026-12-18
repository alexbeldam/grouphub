import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function AdminPlaceholder() {
  const { t } = useTranslation();

  return (
    <main className='mx-auto max-w-240 space-y-4 p-4'>
      <p>{t("admin.placeholder")}</p>
      <Link to='/' className='underline'>
        {t("admin.backToDirectory")}
      </Link>
    </main>
  );
}
