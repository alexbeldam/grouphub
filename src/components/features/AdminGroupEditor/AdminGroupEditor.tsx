import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, LoaderCircle, X } from "lucide-react";
import { useRef, useState, type SyntheticEvent } from "react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CategoryCombobox } from "@/components/commons/CategoryCombobox/CategoryCombobox";
import { CountedField } from "@/components/commons/CountedField/CountedField";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { InviteField } from "@/components/commons/InviteField/InviteField";
import { KindToggle } from "@/components/commons/KindToggle/KindToggle";
import { SwitchRow } from "@/components/commons/SwitchRow/SwitchRow";
import { ResponsiveModal } from "@/components/features/ResponsiveModal/ResponsiveModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { codeOf, useSaveGroup } from "@/hooks/adminGroups";
import type { AdminActionCode, AdminGroupInput } from "@/services/adminGroups";
import { ADMIN_GROUP_STATUSES, type AdminGroup } from "@/types/domain";
import {
  adminGroupSchema,
  EMPTY_ADMIN_GROUP_VALUES,
  toAdminGroupInput,
  type AdminGroupFormValues,
} from "@/utils/adminGroupSchema";
import { errorKeyFor } from "@/utils/apiErrors";
import { focusFirstInvalid, messageAt, type FocusTarget } from "@/utils/formFocus";
import type { NamedCategory } from "@/utils/slugify";
import {
  inviteUrlFor,
  extractInviteCode,
} from "../../../../supabase/functions/_shared/invite-code.ts";

const ID = {
  name: "admin-group-name",
  category: "admin-group-category",
  invite: "admin-group-invite",
  description: "admin-group-description",
  official: "admin-group-official",
  status: "admin-group-status",
} as const;

const STATUS_REOPEN_GUARD_MS = 250;

const FOCUS_ORDER: readonly FocusTarget[] = [
  { path: "name", elementId: ID.name },
  { path: "category", elementId: ID.category },
  { path: "invite", elementId: ID.invite },
  { path: "description", elementId: ID.description },
  { path: "status", elementId: ID.status },
];

interface AdminGroupEditorProps {
  open: boolean;
  group: AdminGroup | null;
  categories: readonly NamedCategory[];
  onClose: () => void;
  onSessionExpired: () => void;
}

function lengthOf(value: string): number {
  return [...value].length;
}

function valuesFor(group: AdminGroup | null): AdminGroupFormValues {
  if (group === null) {
    return EMPTY_ADMIN_GROUP_VALUES;
  }

  return {
    kind: group.kind,
    name: group.name,
    category: { kind: "existing", categoryId: group.category_id },
    invite: group.invite_code,
    description: group.description ?? "",
    isOfficial: group.is_official,
    status: group.status,
  };
}

interface EditorFormProps {
  group: AdminGroup | null;
  categories: readonly NamedCategory[];
  onClose: () => void;
  onSessionExpired: () => void;
}

function EditorForm({ group, categories, onClose, onSessionExpired }: EditorFormProps) {
  const { t } = useTranslation();
  const save = useSaveGroup(onSessionExpired);
  const [errorCode, setErrorCode] = useState<AdminActionCode | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<AdminGroupInput | null>(null);
  const form = useForm<AdminGroupFormValues>({
    resolver: zodResolver(adminGroupSchema),
    defaultValues: valuesFor(group),
    mode: "onBlur",
    shouldFocusError: false,
  });
  const { control, register, handleSubmit, setValue, watch, formState } = form;
  const { errors } = formState;
  const kind = watch("kind");
  const name = watch("name");
  const description = watch("description");
  const invite = watch("invite");
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const statusClosedAt = useRef(0);
  const isEditing = group !== null;
  const inviteCheck = extractInviteCode(invite, kind);

  const message = (path: string) => {
    const key = messageAt(errors, path);
    return key === undefined ? undefined : t(key);
  };

  const persist = async (input: AdminGroupInput) => {
    setErrorCode(null);
    try {
      await save.mutateAsync({ groupId: group?.id ?? null, input });
    } catch (error) {
      setErrorCode(codeOf(error));
      return;
    }
    toast.success(t("admin.groups.editor.saved"));
    onClose();
  };

  const onValid = async (values: AdminGroupFormValues) => {
    const input = toAdminGroupInput(values);
    if (input === null) {
      return;
    }
    if (input.status === "soft_deleted" && group?.status !== "soft_deleted") {
      setPendingRemoval(input);
      return;
    }
    await persist(input);
  };

  const onInvalid = (invalid: FieldErrors<AdminGroupFormValues>) => {
    focusFirstInvalid(FOCUS_ORDER, invalid);
  };

  const confirmRemoval = () => {
    const input = pendingRemoval;
    setPendingRemoval(null);
    if (input !== null) {
      void persist(input);
    }
  };

  const changeStatusOpen = (next: boolean) => {
    if (!next) {
      statusClosedAt.current = Date.now();
    }
    setIsStatusOpen(next);
  };

  const wasStatusJustClosed = () => Date.now() - statusClosedAt.current <= STATUS_REOPEN_GUARD_MS;

  const closeStatusOnPress = (event: SyntheticEvent) => {
    if (!isStatusOpen && !wasStatusJustClosed()) {
      return;
    }
    event.preventDefault();
    changeStatusOpen(false);
  };

  const blockStatusReopen = (event: SyntheticEvent) => {
    if (wasStatusJustClosed()) {
      event.preventDefault();
    }
  };

  const changeKind = (next: AdminGroupFormValues["kind"]) => {
    setValue("kind", next);
    if (next === "channel" && watch("status") === "full") {
      setValue("status", "active");
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onValid, onInvalid)}
      className='flex min-h-0 flex-1 flex-col'
    >
      <div className='min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5'>
        <fieldset
          disabled={save.isPending}
          className='m-0 flex min-w-0 flex-col gap-4 border-0 p-0'
        >
          {errorCode !== null ? (
            <FormNotice variant='danger'>{t(errorKeyFor(errorCode))}</FormNotice>
          ) : null}
          {isEditing ? (
            <div className='flex flex-col gap-1.5'>
              <span className='text-sm font-medium'>{t("fields.kind")}</span>
              <p className='text-sm'>
                {t(kind === "channel" ? "fields.kindChannel" : "fields.kindGroup")}
              </p>
              <p className='text-[13px] text-muted-foreground'>
                {t("admin.groups.editor.kindLocked")}
              </p>
            </div>
          ) : (
            <Controller
              control={control}
              name='kind'
              render={({ field }) => <KindToggle value={field.value} onChange={changeKind} />}
            />
          )}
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
          <div className='flex flex-col gap-2'>
            <Controller
              control={control}
              name='invite'
              render={({ field }) => (
                <InviteField
                  id={ID.invite}
                  kind={kind}
                  value={field.value}
                  onChange={field.onChange}
                  onKindChange={isEditing ? () => undefined : changeKind}
                  hint={t("admin.groups.editor.inviteHint")}
                  error={message("invite")}
                />
              )}
            />
            {inviteCheck.ok ? (
              <Button asChild variant='outline' className='h-11 w-fit gap-2 px-4'>
                <a
                  href={inviteUrlFor(kind, inviteCheck.code)}
                  target='_blank'
                  rel='noopener noreferrer'
                >
                  <ExternalLink size={14} aria-hidden='true' />
                  {t("admin.groups.editor.openLink")}
                </a>
              </Button>
            ) : (
              <Button type='button' variant='outline' disabled className='h-11 w-fit gap-2 px-4'>
                <ExternalLink size={14} aria-hidden='true' />
                {t("admin.groups.editor.openLink")}
              </Button>
            )}
          </div>
          <Controller
            control={control}
            name='isOfficial'
            render={({ field }) => (
              <SwitchRow
                id={ID.official}
                label={t("admin.groups.editor.official")}
                description={t("admin.groups.editor.officialHint")}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          {isEditing ? (
            <Controller
              control={control}
              name='status'
              render={({ field }) => (
                <div className='flex flex-col gap-1.5'>
                  <Label htmlFor={ID.status} className='text-sm font-medium'>
                    {t("admin.groups.editor.status")}
                  </Label>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    open={isStatusOpen}
                    onOpenChange={changeStatusOpen}
                  >
                    <SelectTrigger
                      id={ID.status}
                      onPointerDown={closeStatusOnPress}
                      onClick={blockStatusReopen}
                      className='w-full gap-2 rounded-lg border-border-strong bg-card px-3 py-0 text-base hover:bg-muted data-[size=default]:h-auto data-[size=default]:min-h-11 dark:bg-card dark:hover:bg-muted'
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      position='popper'
                      collisionPadding={8}
                      className='w-(--radix-select-trigger-width) border border-border-strong p-1 ring-0'
                    >
                      {ADMIN_GROUP_STATUSES.filter(
                        (status) => !(status === "full" && kind === "channel"),
                      ).map((status) => (
                        <SelectItem key={status} value={status} className='min-h-11'>
                          {t(`status.${status}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {kind === "channel" ? (
                    <p className='text-[13px] text-muted-foreground'>
                      {t("admin.groups.editor.channelNotFull")}
                    </p>
                  ) : null}
                  <FieldError id={`${ID.status}-error`} message={message("status")} />
                </div>
              )}
            />
          ) : null}
        </fieldset>
      </div>
      <div className='flex shrink-0 gap-2 border-t border-border bg-card p-3'>
        <Button
          type='button'
          variant='outline'
          className='h-11 flex-1 font-semibold'
          onClick={onClose}
        >
          {t("admin.groups.editor.cancel")}
        </Button>
        <Button
          type='submit'
          disabled={save.isPending}
          aria-busy={save.isPending}
          className='h-11 flex-1 gap-2 font-semibold'
        >
          {save.isPending ? (
            <LoaderCircle
              size={16}
              aria-hidden='true'
              className='animate-spin motion-reduce:animate-none'
            />
          ) : null}
          {isEditing ? t("admin.groups.editor.save") : t("admin.groups.editor.create")}
        </Button>
      </div>
      <AlertDialog
        open={pendingRemoval !== null}
        onOpenChange={(next) => !next && setPendingRemoval(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.groups.confirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("admin.groups.confirm.body")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.groups.confirm.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemoval}>
              {t("admin.groups.confirm.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

export function AdminGroupEditor({
  open,
  group,
  categories,
  onClose,
  onSessionExpired,
}: AdminGroupEditorProps) {
  const { t } = useTranslation();
  const title =
    group === null
      ? t("admin.groups.editor.titleCreate")
      : t(`admin.groups.editor.titleEdit_${group.kind}`);

  return (
    <ResponsiveModal open={open} onOpenChange={(next) => !next && onClose()} hasDescription={false}>
      {({ Title, Close }) => (
        <div className='flex min-h-0 flex-1 flex-col'>
          <div className='flex shrink-0 items-start gap-2 px-4 pt-4 sm:px-5 sm:pt-5'>
            <div className='mr-auto min-w-0 self-center'>
              <Title>{title}</Title>
            </div>
            <Close>
              <X size={20} aria-hidden='true' />
              <span className='sr-only'>{t("form.close")}</span>
            </Close>
          </div>
          <EditorForm
            key={group?.id ?? "new"}
            group={group}
            categories={categories}
            onClose={onClose}
            onSessionExpired={onSessionExpired}
          />
        </div>
      )}
    </ResponsiveModal>
  );
}
