import { useTranslation } from "react-i18next";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import type { SubmitFailureCode } from "@/services/edgeFunction";
import { errorKeyFor, FORM_ERROR_KEYS } from "@/utils/apiErrors";

interface SubmitNoticeProps {
  errorCode: SubmitFailureCode | null;
  showSummary: boolean;
}

export function SubmitNotice({ errorCode, showSummary }: SubmitNoticeProps) {
  const { t } = useTranslation();

  if (errorCode !== null) {
    return <FormNotice variant='danger'>{t(errorKeyFor(errorCode))}</FormNotice>;
  }
  if (showSummary) {
    return <FormNotice variant='danger'>{t(FORM_ERROR_KEYS.summary)}</FormNotice>;
  }
  return null;
}
