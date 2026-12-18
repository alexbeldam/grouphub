import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CategoryCombobox } from "@/components/commons/CategoryCombobox/CategoryCombobox";
import { ConsentField } from "@/components/commons/ConsentField/ConsentField";
import { CountedField } from "@/components/commons/CountedField/CountedField";
import { RulesCallout } from "@/components/commons/RulesCallout/RulesCallout";
import { SubmitButton } from "@/components/commons/SubmitButton/SubmitButton";
import { SubmitNotice } from "@/components/features/SuggestDialog/SubmitNotice";
import { Turnstile } from "@/components/features/Turnstile/Turnstile";
import { useSuggest } from "@/hooks/suggest";
import { useSubmitForm } from "@/hooks/submitForm";
import { submitGroupIdea } from "@/services/suggestion";
import { focusFirstInvalid, messageAt, type FocusTarget } from "@/utils/formFocus";
import type { NamedCategory } from "@/utils/slugify";
import {
  EMPTY_IDEA_VALUES,
  ideaFormSchema,
  toIdeaInput,
  type IdeaFormValues,
} from "@/utils/suggestionSchemas";

const ID = {
  name: "suggest-idea-name",
  category: "suggest-idea-category",
  pitch: "suggest-idea-pitch",
  contact: "suggest-idea-contact",
} as const;

const FOCUS_ORDER: readonly FocusTarget[] = [
  { path: "name", elementId: ID.name },
  { path: "category", elementId: ID.category },
  { path: "pitch", elementId: ID.pitch },
  { path: "contact.contactWhatsapp", elementId: `${ID.contact}-phone` },
  { path: "contact.isContactConsented", elementId: `${ID.contact}-consent` },
];

interface IdeaStepProps {
  categories: readonly NamedCategory[];
}

function lengthOf(value: string): number {
  return [...value].length;
}

export function IdeaStep({ categories }: IdeaStepProps) {
  const { t } = useTranslation();
  const { getDraft, saveDraft, clearDrafts, goToStep } = useSuggest();
  const { turnstileRef, pending, errorCode, submit } = useSubmitForm();
  const [blocked, setBlocked] = useState(false);
  const form = useForm<IdeaFormValues>({
    resolver: zodResolver(ideaFormSchema),
    defaultValues: getDraft("idea") ?? EMPTY_IDEA_VALUES,
    mode: "onBlur",
    shouldFocusError: false,
  });
  const { control, register, handleSubmit, watch, getValues, formState } = form;
  const { errors } = formState;
  const name = watch("name");
  const pitch = watch("pitch");

  useEffect(() => {
    const subscription = watch(() => saveDraft("idea", getValues()));
    return () => subscription.unsubscribe();
  }, [watch, getValues, saveDraft]);

  const message = (path: string) => {
    const key = messageAt(errors, path);
    return key === undefined ? undefined : t(key);
  };

  const onValid = async (values: IdeaFormValues) => {
    setBlocked(false);
    const input = toIdeaInput(values);
    if (input === null) {
      return;
    }
    const sent = await submit((token) => submitGroupIdea(input, token));
    if (!sent) {
      return;
    }
    clearDrafts();
    goToStep("thanks");
  };

  const onInvalid = (invalid: FieldErrors<IdeaFormValues>) => {
    setBlocked(true);
    focusFirstInvalid(FOCUS_ORDER, invalid);
  };

  return (
    <form noValidate onSubmit={handleSubmit(onValid, onInvalid)} className='flex flex-col gap-4'>
      <RulesCallout />
      <SubmitNotice errorCode={errorCode} showSummary={blocked && Object.keys(errors).length > 0} />
      <fieldset disabled={pending} className='m-0 flex min-w-0 flex-col gap-4 border-0 p-0'>
        <CountedField
          {...register("name")}
          id={ID.name}
          label={t("fields.name")}
          placeholder={t("fields.namePlaceholder")}
          max={100}
          count={lengthOf(name)}
          error={message("name")}
          autoComplete='off'
        />
        <Controller
          control={control}
          name='category'
          render={({ field }) => (
            <CategoryCombobox
              id={ID.category}
              categories={categories}
              value={field.value}
              onChange={field.onChange}
              error={message("category")}
            />
          )}
        />
        <CountedField
          {...register("pitch")}
          id={ID.pitch}
          label={t("fields.pitch")}
          max={300}
          count={lengthOf(pitch)}
          error={message("pitch")}
          multiline
        />
        <div className='flex flex-col gap-1'>
          <Controller
            control={control}
            name='contact'
            render={({ field }) => (
              <ConsentField
                id={ID.contact}
                value={field.value}
                onChange={field.onChange}
                phoneError={message("contact.contactWhatsapp")}
                consentError={message("contact.isContactConsented")}
              />
            )}
          />
          <p className='text-[13px] text-muted-foreground'>{t("suggest.idea.phoneHint")}</p>
        </div>
      </fieldset>
      <p className='text-[13px] text-muted-foreground'>{t("suggest.falseReports")}</p>
      <Turnstile ref={turnstileRef} />
      <SubmitButton pending={pending}>
        <Plus size={16} aria-hidden='true' />
        {t("suggest.idea.submit")}
      </SubmitButton>
    </form>
  );
}
