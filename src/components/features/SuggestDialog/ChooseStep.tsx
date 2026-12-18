import { ChevronRight, Lightbulb, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RulesCallout } from "@/components/commons/RulesCallout/RulesCallout";
import type { SuggestStep } from "@/hooks/suggest";
import { cn } from "@/utils/cn";

type ChoiceStep = Extract<SuggestStep, "admin" | "member" | "idea">;

interface Choice {
  step: ChoiceStep;
  Icon: LucideIcon;
  cardClass: string;
  iconClass: string;
  titleClass: string;
}

const CHOICES: readonly Choice[] = [
  {
    step: "admin",
    Icon: ShieldCheck,
    cardClass: "border-primary dark:border-ring",
    iconClass: "bg-accent text-accent-foreground",
    titleClass: "font-semibold",
  },
  {
    step: "member",
    Icon: Users,
    cardClass: "border-border-strong",
    iconClass: "bg-muted",
    titleClass: "font-semibold",
  },
  {
    step: "idea",
    Icon: Lightbulb,
    cardClass: "border-dashed border-border-strong",
    iconClass: "bg-muted",
    titleClass: "font-medium",
  },
];

interface ChooseStepProps {
  onChoose: (step: ChoiceStep) => void;
}

export function ChooseStep({ onChoose }: ChooseStepProps) {
  const { t } = useTranslation();

  return (
    <>
      <div className='flex flex-col gap-2'>
        {CHOICES.map(({ step, Icon, cardClass, iconClass, titleClass }) => (
          <button
            key={step}
            type='button'
            onClick={() => onChoose(step)}
            className={cn(
              "flex min-h-18 w-full items-center gap-3 rounded-lg border bg-card p-3 text-left transition-all hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-99 active:bg-secondary",
              cardClass,
            )}
          >
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-full",
                iconClass,
              )}
            >
              <Icon size={20} aria-hidden='true' />
            </span>
            <span className='flex min-w-0 flex-1 flex-col'>
              <span className={cn("text-[15px]", titleClass)}>
                {t(`suggest.cards.${step}.title`)}
              </span>
              <span className='text-[13px] text-muted-foreground'>
                {t(`suggest.cards.${step}.description`)}
              </span>
            </span>
            <ChevronRight size={20} aria-hidden='true' className='shrink-0 text-muted-foreground' />
          </button>
        ))}
      </div>
      <RulesCallout showHelpRow />
    </>
  );
}
