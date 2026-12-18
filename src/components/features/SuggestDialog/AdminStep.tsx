import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CategoryCombobox } from "@/components/commons/CategoryCombobox/CategoryCombobox";
import { ConsentField } from "@/components/commons/ConsentField/ConsentField";
import { CountedField } from "@/components/commons/CountedField/CountedField";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { InviteField } from "@/components/commons/InviteField/InviteField";
import { KindToggle } from "@/components/commons/KindToggle/KindToggle";
import { RulesCallout } from "@/components/commons/RulesCallout/RulesCallout";
import { SubmitButton } from "@/components/commons/SubmitButton/SubmitButton";
import { SubmitNotice } from "@/components/features/SuggestDialog/SubmitNotice";
import { Turnstile } from "@/components/features/Turnstile/Turnstile";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useSuggest } from "@/hooks/suggest";
import { useSubmitForm } from "@/hooks/submitForm";
import { submitExistingGroup } from "@/services/suggestion";
import { focusFirstInvalid, messageAt, type FocusTarget } from "@/utils/formFocus";
import type { NamedCategory } from "@/utils/slugify";
import {
  adminFormSchema,
  EMPTY_ADMIN_VALUES,
  toExistingInput,
  type AdminFormValues,
} from "@/utils/suggestionSchemas";

const ID = {
  name: "suggest-admin-name",
  category: "suggest-admin-category",
  invite: "suggest-admin-invite",
  description: "suggest-admin-description",
  contact: "suggest-admin-contact",
  declaration: "suggest-admin-declaration",
} as const;

const FOCUS_ORDER: readonly FocusTarget[] = [
  { path: "name", elementId: ID.name },
  { path: "category", elementId: ID.category },
  { path: "invite", elementId: ID.invite },
  { path: "description", elementId: ID.description },
  { path: "contact.contactWhatsapp", elementId: `${ID.contact}-phone` },
  { path: "contact.isContactConsented", elementId: `${ID.contact}-consent` },
  { path: "declaration", elementId: ID.declaration },
];

interface AdminStepProps {
  categories: readonly NamedCategory[];
}

function lengthOf(value: string): number {
  return [...value].length;
}

export function AdminStep({ categories }: AdminStepProps) {
  const { t } = useTranslation();
  const { getDraft, saveDraft, clearDrafts, goToStep } = useSuggest();
  const { turnstileRef, pending, errorCode, submit } = useSubmitForm();
  const [blocked, setBlocked] = useState(false);
  const form = useForm<AdminFormValues>({
    resolver: zodResolver(adminFormSchema),
    defaultValues: getDraft("admin") ?? EMPTY_ADMIN_VALUES,
    mode: "onBlur",
    shouldFocusError: false,
  });
  const { control, register, handleSubmit, setValue, watch, getValues, formState } = form;
  const { errors } = formState;
  const kind = watch("kind");
  const name = watch("name");
  const description = watch("description");

  useEffect(() => {
    const subscription = watch(() => saveDraft("admin", getValues()));
    return () => subscription.unsubscribe();
  }, [watch, getValues, saveDraft]);

  const message = (path: string) => {
    const key = messageAt(errors, path);
    return key === undefined ? undefined : t(key);
  };

  const onValid = async (values: AdminFormValues) => {
    setBlocked(false);
    const input = toExistingInput(values);
    if (input === null) {
      return;
    }
    const sent = await submit((token) => submitExistingGroup(input, token));
    if (!sent) {
      return;
    }
    clearDrafts();
    goToStep("thanks");
  };

  const onInvalid = (invalid: FieldErrors<AdminFormValues>) => {
    setBlocked(true);
    focusFirstInvalid(FOCUS_ORDER, invalid);
  };

  return (
    <form noValidate onSubmit={handleSubmit(onValid, onInvalid)} className='flex flex-col gap-4'>
      <FormNotice variant='neutral'>{t("suggest.admin.notice")}</FormNotice>
      <RulesCallout />
      <SubmitNotice errorCode={errorCode} showSummary={blocked && Object.keys(errors).length > 0} />
      <fieldset disabled={pending} className='m-0 flex min-w-0 flex-col gap-4 border-0 p-0'>
        <Controller
          control={control}
          name='kind'
          render={({ field }) => <KindToggle value={field.value} onChange={field.onChange} />}
        />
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
        <Controller
          control={control}
          name='invite'
          render={({ field }) => (
            <InviteField
              id={ID.invite}
              kind={kind}
              value={field.value}
              onChange={field.onChange}
              onKindChange={(next) => setValue("kind", next)}
              error={message("invite")}
            />
          )}
        />
        <CountedField
          {...register("description")}
          id={ID.description}
          label={t("fields.description")}
          max={300}
          count={lengthOf(description)}
          error={message("description")}
          multiline
        />
        <Controller
          control={control}
          name='contact'
          render={({ field }) => (
            <ConsentField
              id={ID.contact}
              label={t("suggest.admin.phoneLabel")}
              required
              value={field.value}
              onChange={field.onChange}
              phoneError={message("contact.contactWhatsapp")}
              consentError={message("contact.isContactConsented")}
            />
          )}
        />
        <Controller
          control={control}
          name='declaration'
          render={({ field }) => (
            <div className='flex flex-col gap-1'>
              <div className='flex min-h-11 items-start gap-3 py-2.5'>
                <Checkbox
                  id={ID.declaration}
                  checked={field.value}
                  aria-invalid={message("declaration") !== undefined}
                  aria-describedby={`${ID.declaration}-error`}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
                <Label htmlFor={ID.declaration} className='text-sm leading-5 font-normal'>
                  {t(`suggest.admin.declaration_${kind}`)}
                </Label>
              </div>
              <FieldError id={`${ID.declaration}-error`} message={message("declaration")} />
            </div>
          )}
        />
      </fieldset>
      <p className='text-[13px] text-muted-foreground'>{t("suggest.falseReports")}</p>
      <Turnstile ref={turnstileRef} />
      <SubmitButton pending={pending}>
        <Plus size={16} aria-hidden='true' />
        {t("suggest.admin.submit")}
      </SubmitButton>
    </form>
  );
}
