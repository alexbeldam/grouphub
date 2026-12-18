import { ArrowLeft, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ThankYou } from "@/components/commons/ThankYou/ThankYou";
import { GroupPicker } from "@/components/features/ReportDialog/GroupPicker";
import { ReportForm } from "@/components/features/ReportDialog/ReportForm";
import { ResponsiveModal } from "@/components/features/ResponsiveModal/ResponsiveModal";
import { Button } from "@/components/ui/button";
import { useGroups } from "@/hooks/groups";
import { useReport } from "@/hooks/report";
import type { Group } from "@/types/domain";

function useListedGroups(): Group[] | null {
  const state = useGroups();
  return state.status === "loading" || state.status === "failed" ? null : state.groups;
}

export function ReportDialog() {
  const { t } = useTranslation();
  const {
    isOpen,
    step,
    group,
    preset,
    canGoBack,
    closeReport,
    backToPicker,
    chooseGroup,
    finishReport,
  } = useReport();
  const listed = useListedGroups();
  const target = group === null ? null : (listed?.find(({ id }) => id === group.id) ?? group);
  const hasDescription = step !== "thanks";
  const description =
    step === "form" && target !== null
      ? t("report.description", { name: target.name })
      : t("report.pickerDescription");

  return (
    <ResponsiveModal
      open={isOpen}
      onOpenChange={(open) => !open && closeReport()}
      hasDescription={hasDescription}
    >
      {({ Title, Description, Close }) => (
        <div className='flex min-h-0 flex-col'>
          <div className='flex shrink-0 items-start gap-2 px-4 pt-4 sm:px-5 sm:pt-5'>
            {canGoBack && (
              <Button
                type='button'
                variant='ghost'
                className='size-11 shrink-0'
                onClick={backToPicker}
              >
                <ArrowLeft size={20} aria-hidden='true' />
                <span className='sr-only'>{t("report.back")}</span>
              </Button>
            )}
            <div className='mr-auto min-w-0 self-center'>
              <Title>{t("report.title")}</Title>
            </div>
            <Close>
              <X size={20} aria-hidden='true' />
              <span className='sr-only'>{t("report.close")}</span>
            </Close>
          </div>
          <div className='flex flex-col gap-4 overflow-y-auto p-4 sm:p-5'>
            {hasDescription && (
              <Description className='text-[13px] leading-4.5 text-muted-foreground'>
                {description}
              </Description>
            )}
            {step === "pick" && <GroupPicker groups={listed} onContinue={chooseGroup} />}
            {step === "form" && target !== null && (
              <ReportForm key={target.id} group={target} preset={preset} onSent={finishReport} />
            )}
            {step === "thanks" && (
              <ThankYou
                title={t("form.thanksTitle")}
                body={t("form.thanksBody")}
                onClose={closeReport}
              />
            )}
          </div>
        </div>
      )}
    </ResponsiveModal>
  );
}
