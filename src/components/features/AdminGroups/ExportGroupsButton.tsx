import { Download, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { Button } from "@/components/ui/button";
import { useExportGroups } from "@/hooks/adminGroups";

interface ExportGroupsButtonProps {
  onSessionExpired: () => void;
}

export function ExportGroupsButton({ onSessionExpired }: ExportGroupsButtonProps) {
  const { t } = useTranslation();
  const { mutate, isPending, isError } = useExportGroups(onSessionExpired);

  const exportGroups = () => {
    mutate(undefined, {
      onSuccess: (fileName) => toast.success(t("admin.groups.export.success", { fileName })),
    });
  };

  return (
    <>
      <Button
        type='button'
        variant='ghost'
        disabled={isPending}
        aria-busy={isPending}
        onClick={exportGroups}
        className='h-11 gap-2 px-3 font-medium'
      >
        {isPending ? (
          <LoaderCircle
            size={16}
            aria-hidden='true'
            className='animate-spin motion-reduce:animate-none'
          />
        ) : (
          <Download size={16} aria-hidden='true' />
        )}
        {isPending
          ? t("admin.groups.export.exporting")
          : isError
            ? t("admin.groups.export.retry")
            : t("admin.groups.export.button")}
      </Button>
      {isError && !isPending ? (
        <div className='basis-full'>
          <FormNotice variant='danger'>{t("admin.groups.export.failure")}</FormNotice>
        </div>
      ) : null}
    </>
  );
}
