import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Flag } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ConsentField } from "@/components/commons/ConsentField/ConsentField";
import { CountedField } from "@/components/commons/CountedField/CountedField";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { InviteField } from "@/components/commons/InviteField/InviteField";
import { LinkChoiceToggle } from "@/components/commons/LinkChoiceToggle/LinkChoiceToggle";
import { ReasonPicker } from "@/components/commons/ReasonPicker/ReasonPicker";
import { StatusBadge } from "@/components/commons/StatusBadge/StatusBadge";
import { SubmitButton } from "@/components/commons/SubmitButton/SubmitButton";
import { SubmitNotice } from "@/components/features/SuggestDialog/SubmitNotice";
import { Turnstile } from "@/components/features/Turnstile/Turnstile";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { ReportPreset } from "@/hooks/report";
import { useSubmitForm } from "@/hooks/submitForm";
import { GROUPS_QUERY_KEY } from "@/services/groups";
import { submitReport } from "@/services/report";
import type { Group } from "@/types/domain";
import { focusFirstInvalid, messageAt, type FocusTarget } from "@/utils/formFocus";
import {
  createReportSchema,
  emptyReportValues,
  reasonsFor,
  toReportInput,
  type ReportFormValues,
} from "@/utils/reportSchemas";
import type { ReportReason } from "../../../../supabase/functions/_shared/domain.ts";

const ID = {
  reason: "report-reason",
  newLink: "report-new-link",
  details: "report-details",
  contact: "report-contact",
  admin: "report-admin",
} as const;

const FOCUS_ORDER: readonly FocusTarget[] = [
  { path: "reason", elementId: ID.reason },
  { path: "newLink", elementId: ID.newLink },
  { path: "isAdmin", elementId: ID.admin },
  { path: "contact.contactWhatsapp", elementId: `${ID.contact}-phone` },
  { path: "contact.isContactConsented", elementId: `${ID.contact}-consent` },
  { path: "details", elementId: ID.details },
];

interface ReportFormProps {
  group: Group;
  preset: ReportPreset | null;
  onSent: () => void;
}

function submitLabelKey(reason: ReportReason | null, values: ReportFormValues): string {
  if (reason === null) {
    return "report.submit.none";
  }
  if (reason === "broken_link") {
    return `report.submit.broken_link_${values.linkChoice}`;
  }
  return `report.submit.${reason}`;
}

function lengthOf(value: string): number {
  return [...value].length;
}

export function ReportForm({ group, preset, onSent }: ReportFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { turnstileRef, pending, errorCode, submit, clearError } = useSubmitForm();
  const reasons = useMemo(() => reasonsFor(group), [group]);
  const schema = useMemo(() => createReportSchema(group), [group]);
  const form = useForm<ReportFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyReportValues(preset?.reason ?? null, preset?.linkChoice ?? "have"),
    mode: "onBlur",
    shouldFocusError: false,
  });
  const { control, register, handleSubmit, setValue, reset, watch, formState } = form;
  const { errors, submitCount } = formState;
  const values = watch();
  const { reason, linkChoice, details } = values;
  const isStatusChanged = errorCode === "GROUP_STATUS_CHANGED";
  const isUnavailable = errorCode === "GROUP_NOT_AVAILABLE";

  useEffect(() => {
    if (reason !== null && !reasons.includes(reason)) {
      setValue("reason", null);
    }
  }, [reason, reasons, setValue]);

  useEffect(() => {
    if (errorCode !== "GROUP_STATUS_CHANGED") {
      return;
    }
    setValue("reason", null);
    void queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
  }, [errorCode, queryClient, setValue]);

  const message = (path: string) => {
    const key = messageAt(errors, path);
    return key === undefined ? undefined : t(key);
  };

  const changeReason = (next: ReportReason) => {
    reset(emptyReportValues(next));
    clearError();
  };

  const onValid = async (submitted: ReportFormValues) => {
    const input = toReportInput(submitted, group);
    if (input === null) {
      return;
    }
    const sent = await submit((token) => submitReport(input, token));
    if (sent) {
      onSent();
    }
  };

  const onInvalid = (invalid: FieldErrors<ReportFormValues>) => {
    focusFirstInvalid(FOCUS_ORDER, invalid);
  };

  return (
    <form noValidate onSubmit={handleSubmit(onValid, onInvalid)} className='flex flex-col gap-4'>
      <FormNotice variant='neutral'>
        <span className='flex flex-wrap items-center gap-2'>
          <StatusBadge status={group.status} />
          <strong className='font-semibold'>{group.name}</strong>
        </span>
      </FormNotice>
      {isStatusChanged && <FormNotice variant='neutral'>{t("report.statusChanged")}</FormNotice>}
      <SubmitNotice
        errorCode={isStatusChanged ? null : errorCode}
        showSummary={submitCount > 0 && Object.keys(errors).length > 0}
      />
      <fieldset disabled={pending} className='m-0 flex min-w-0 flex-col gap-4 border-0 p-0'>
        <Controller
          control={control}
          name='reason'
          render={({ field }) => (
            <ReasonPicker
              id={ID.reason}
              reasons={reasons}
              value={field.value}
              onChange={changeReason}
              error={message("reason")}
            />
          )}
        />
        {reason === "broken_link" && (
          <Controller
            control={control}
            name='linkChoice'
            render={({ field }) => (
              <LinkChoiceToggle value={field.value} onChange={field.onChange} />
            )}
          />
        )}
        {reason === "broken_link" && linkChoice === "have" && (
          <>
            <Controller
              control={control}
              name='newLink'
              render={({ field }) => (
                <InviteField
                  id={ID.newLink}
                  label={t("report.newLink")}
                  kind={group.kind}
                  value={field.value}
                  onChange={field.onChange}
                  onKindChange={() => undefined}
                  error={message("newLink")}
                />
              )}
            />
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
          </>
        )}
        {reason === "abusive" && (
          <>
            <CountedField
              {...register("details")}
              id={ID.details}
              label={t("report.details")}
              max={300}
              count={lengthOf(details)}
              error={message("details")}
              multiline
            />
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
          </>
        )}
        {reason === "admin_takedown" && (
          <>
            <Controller
              control={control}
              name='isAdmin'
              render={({ field }) => (
                <div className='flex flex-col gap-1'>
                  <div className='flex min-h-11 items-start gap-3 py-2.5'>
                    <Checkbox
                      id={ID.admin}
                      checked={field.value}
                      aria-invalid={message("isAdmin") !== undefined}
                      aria-describedby={`${ID.admin}-error`}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                    <Label htmlFor={ID.admin} className='text-sm leading-5 font-normal'>
                      {t("report.takedownAdmin")}
                    </Label>
                  </div>
                  <FieldError id={`${ID.admin}-error`} message={message("isAdmin")} />
                </div>
              )}
            />
            <Controller
              control={control}
              name='contact'
              render={({ field }) => (
                <ConsentField
                  id={ID.contact}
                  label={t("report.takedownPhone")}
                  required
                  value={field.value}
                  onChange={field.onChange}
                  phoneError={message("contact.contactWhatsapp")}
                  consentError={message("contact.isContactConsented")}
                />
              )}
            />
            <CountedField
              {...register("details")}
              id={ID.details}
              label={t("report.takedownReason")}
              max={300}
              count={lengthOf(details)}
              error={message("details")}
              multiline
            />
          </>
        )}
      </fieldset>
      <p className='text-[13px] text-muted-foreground'>{t("suggest.falseReports")}</p>
      <Turnstile ref={turnstileRef} />
      <SubmitButton pending={pending} disabled={isUnavailable}>
        <Flag size={16} aria-hidden='true' />
        {t(submitLabelKey(reason, values))}
      </SubmitButton>
    </form>
  );
}
