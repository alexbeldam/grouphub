import { ArrowLeft, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ChooseStep } from "@/components/features/SuggestDialog/ChooseStep";
import { AdminStep } from "@/components/features/SuggestDialog/AdminStep";
import { IdeaStep } from "@/components/features/SuggestDialog/IdeaStep";
import { MemberStep } from "@/components/features/SuggestDialog/MemberStep";
import { ThankYou } from "@/components/commons/ThankYou/ThankYou";
import { ResponsiveModal } from "@/components/features/ResponsiveModal/ResponsiveModal";
import { Button } from "@/components/ui/button";
import { useSuggest, type SuggestStep } from "@/hooks/suggest";
import { useCategories } from "@/hooks/suggestionForms";

const STEPS_WITH_BACK: readonly SuggestStep[] = ["admin", "member", "idea"];
const STEPS_WITH_DESCRIPTION: readonly SuggestStep[] = ["choose", "member", "idea"];

export function SuggestDialog() {
  const { t } = useTranslation();
  const { isOpen, step, closeSuggest, goToStep } = useSuggest();
  const categories = useCategories();
  const hasBack = STEPS_WITH_BACK.includes(step);
  const hasDescription = STEPS_WITH_DESCRIPTION.includes(step);

  return (
    <ResponsiveModal
      open={isOpen}
      onOpenChange={(open) => !open && closeSuggest()}
      hasDescription={hasDescription}
    >
      {({ Title, Description, Close }) => (
        <div className='flex min-h-0 flex-col'>
          <div className='flex shrink-0 items-start gap-2 px-4 pt-4 sm:px-5 sm:pt-5'>
            {hasBack && (
              <Button
                type='button'
                variant='ghost'
                className='size-11 shrink-0'
                onClick={() => goToStep("choose")}
              >
                <ArrowLeft size={20} aria-hidden='true' />
                <span className='sr-only'>{t("suggest.back")}</span>
              </Button>
            )}
            <div className='mr-auto min-w-0 self-center'>
              <Title>{t(`suggest.steps.${step}.title`)}</Title>
            </div>
            <Close>
              <X size={20} aria-hidden='true' />
              <span className='sr-only'>{t("suggest.close")}</span>
            </Close>
          </div>
          <div className='flex flex-col gap-4 overflow-y-auto p-4 sm:p-5'>
            {hasDescription && (
              <Description className='text-[13px] leading-4.5 text-muted-foreground'>
                {t(`suggest.steps.${step}.description`)}
              </Description>
            )}
            {step === "choose" && <ChooseStep onChoose={goToStep} />}
            {step === "member" && <MemberStep />}
            {step === "admin" && <AdminStep categories={categories} />}
            {step === "idea" && <IdeaStep categories={categories} />}
            {step === "thanks" && (
              <ThankYou
                title={t("form.thanksTitle")}
                body={t("form.thanksBody")}
                onClose={closeSuggest}
              />
            )}
          </div>
        </div>
      )}
    </ResponsiveModal>
  );
}
