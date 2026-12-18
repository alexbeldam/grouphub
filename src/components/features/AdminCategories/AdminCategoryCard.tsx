import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Check, Info, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDeleteCategory, useMoveCategory, useRenameCategory } from "@/hooks/adminCategories";
import { codeOf } from "@/hooks/adminGroups";
import type { MoveDirection } from "@/services/adminCategories";
import type { AdminCategory } from "@/types/domain";
import {
  categoryActionErrorKey,
  categoryNameSchema,
  isCategoryInUse,
  moveAvailability,
  type CategoryNameValues,
} from "@/utils/adminCategories";
import { cn } from "@/utils/cn";

interface AdminCategoryCardProps {
  category: AdminCategory;
  index: number;
  total: number;
  onSessionExpired: () => void;
  onVanished: () => void;
}

const ICON_BUTTON = "size-11 p-0";
const DANGER_OUTLINE =
  "border-status-danger text-status-danger enabled:hover:bg-status-danger/10 enabled:hover:text-status-danger enabled:active:bg-status-danger/18 aria-disabled:opacity-50 aria-disabled:cursor-not-allowed";

interface RenameFormProps {
  category: AdminCategory;
  onDone: () => void;
  onSessionExpired: () => void;
  onVanished: () => void;
  onFailed: (key: string) => void;
}

function RenameForm({ category, onDone, onSessionExpired, onVanished, onFailed }: RenameFormProps) {
  const { t } = useTranslation();
  const rename = useRenameCategory(onSessionExpired);
  const [duplicate, setDuplicate] = useState(false);
  const { register, handleSubmit, formState, setFocus } = useForm<CategoryNameValues>({
    resolver: zodResolver(categoryNameSchema),
    defaultValues: { name: category.name },
    shouldFocusError: false,
  });
  const fieldId = `category-name-${category.id}`;
  const errorId = `${fieldId}-error`;
  const validationKey = formState.errors.name?.message;
  const message = duplicate
    ? t("errors.categoryExists")
    : validationKey
      ? t(validationKey)
      : undefined;

  useEffect(() => {
    setFocus("name");
  }, [setFocus]);

  const submit = handleSubmit(async ({ name }) => {
    if (name === category.name) {
      onDone();
      return;
    }

    setDuplicate(false);
    try {
      await rename.mutateAsync({ categoryId: category.id, name });
    } catch (error) {
      const code = codeOf(error);
      if (code === "CATEGORY_EXISTS") {
        setDuplicate(true);
        return;
      }
      if (code === "NOT_FOUND") {
        onVanished();
        return;
      }
      onFailed(categoryActionErrorKey(code));
      return;
    }

    toast.success(t("admin.categories.rename.saved"));
    onDone();
  });

  const cancelOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onDone();
    }
  };

  return (
    <form onSubmit={submit} noValidate className='flex flex-col gap-2'>
      <div className='flex flex-col gap-1.5'>
        <Label htmlFor={fieldId} className='text-sm font-medium'>
          {t("admin.categories.rename.label")}
        </Label>
        <Input
          id={fieldId}
          autoComplete='off'
          aria-invalid={message ? true : undefined}
          aria-describedby={errorId}
          onKeyDown={cancelOnEscape}
          className={cn("h-11 text-base", message && "border-status-danger")}
          {...register("name", { onChange: () => setDuplicate(false) })}
        />
        <FieldError id={errorId} message={message} />
      </div>
      <div className='flex justify-end gap-2'>
        <Button type='button' variant='outline' className='h-11 px-4' onClick={onDone}>
          {t("admin.categories.rename.cancel")}
        </Button>
        <Button type='submit' disabled={rename.isPending} className='h-11 gap-2 px-4'>
          {rename.isPending ? (
            <LoaderCircle
              size={16}
              aria-hidden='true'
              className='animate-spin motion-reduce:animate-none'
            />
          ) : (
            <Check size={16} aria-hidden='true' />
          )}
          {t("admin.categories.rename.save")}
        </Button>
      </div>
    </form>
  );
}

export function AdminCategoryCard({
  category,
  index,
  total,
  onSessionExpired,
  onVanished,
}: AdminCategoryCardProps) {
  const { t } = useTranslation();
  const move = useMoveCategory(onSessionExpired);
  const remove = useDeleteCategory(onSessionExpired);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [noticeKey, setNoticeKey] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const upButton = useRef<HTMLButtonElement>(null);
  const downButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<MoveDirection | null>(null);
  const { canMoveUp, canMoveDown } = moveAvailability(index, total);
  const inUse = isCategoryInUse(category);
  const usageSummary = new Intl.ListFormat("pt-BR", { type: "conjunction" }).format(
    [
      category.groupCount > 0
        ? t("admin.categories.delete.usageGroups", { count: category.groupCount })
        : null,
      category.pendingSubmissionCount > 0
        ? t("admin.categories.delete.usageSubmissions", {
            count: category.pendingSubmissionCount,
          })
        : null,
    ].filter((part): part is string => part !== null),
  );

  useEffect(() => {
    const direction = pendingFocus.current;
    if (direction === null) {
      return;
    }

    const pressed = direction === "up" ? upButton.current : downButton.current;
    const other = direction === "up" ? downButton.current : upButton.current;
    const target = pressed?.disabled ? other : pressed;
    target?.focus();
    pendingFocus.current = null;
  }, [index, total, focusTick]);

  const handleMove = async (direction: MoveDirection) => {
    setNoticeKey(null);
    pendingFocus.current = direction;
    try {
      await move.mutateAsync({ categoryId: category.id, direction });
    } catch (error) {
      pendingFocus.current = null;
      const code = codeOf(error);
      if (code === "NOT_FOUND") {
        onVanished();
        return;
      }
      setNoticeKey(categoryActionErrorKey(code));
      return;
    }
    setFocusTick((tick) => tick + 1);
  };

  const handleDelete = async () => {
    setNoticeKey(null);
    try {
      await remove.mutateAsync(category.id);
    } catch (error) {
      const code = codeOf(error);
      if (code === "NOT_FOUND") {
        onVanished();
        return;
      }
      setNoticeKey(categoryActionErrorKey(code));
      return;
    }
    toast.success(t("admin.categories.delete.deleted"));
  };

  const requestDelete = () => {
    if (inUse) {
      return;
    }
    setIsConfirming(true);
  };

  return (
    <li className='flex flex-col gap-2 rounded-lg border border-border bg-card p-3'>
      {noticeKey ? <FormNotice variant='danger'>{t(noticeKey)}</FormNotice> : null}
      {isRenaming ? (
        <RenameForm
          category={category}
          onDone={() => setIsRenaming(false)}
          onSessionExpired={onSessionExpired}
          onVanished={onVanished}
          onFailed={setNoticeKey}
        />
      ) : (
        <>
          <div className='flex items-center gap-2'>
            <span
              aria-label={t("admin.categories.position", { position: index + 1 })}
              className='inline-flex h-5 min-w-6 shrink-0 items-center justify-center rounded-md border border-border-strong px-1.5 text-xs font-medium text-muted-foreground tabular-nums'
            >
              {index + 1}
            </span>
            <h3 className='min-w-0 flex-1 truncate text-[15px] font-semibold'>{category.name}</h3>
            <span
              aria-label={t("admin.categories.groupsBadge", { count: category.groupCount })}
              className='inline-flex h-5 min-w-6 shrink-0 items-center justify-center rounded-full bg-secondary px-1.75 text-xs font-medium text-muted-foreground tabular-nums'
            >
              {category.groupCount}
            </span>
          </div>
          {inUse ? (
            <p className='flex items-start gap-1.5 text-xs text-muted-foreground'>
              <Info size={14} aria-hidden='true' className='mt-px shrink-0' />
              {t("admin.categories.delete.inUse", { usage: usageSummary })}
            </p>
          ) : null}
          <div className='flex items-center gap-2'>
            <Button
              ref={upButton}
              type='button'
              variant='outline'
              className={ICON_BUTTON}
              disabled={!canMoveUp || move.isPending}
              aria-label={t("admin.categories.moveUp", { name: category.name })}
              onClick={() => void handleMove("up")}
            >
              <ArrowUp size={18} aria-hidden='true' />
            </Button>
            <Button
              ref={downButton}
              type='button'
              variant='outline'
              className={ICON_BUTTON}
              disabled={!canMoveDown || move.isPending}
              aria-label={t("admin.categories.moveDown", { name: category.name })}
              onClick={() => void handleMove("down")}
            >
              <ArrowDown size={18} aria-hidden='true' />
            </Button>
            <span className='flex-1' />
            <Button
              type='button'
              variant='outline'
              className={ICON_BUTTON}
              aria-label={t("admin.categories.rename.action", { name: category.name })}
              onClick={() => {
                setNoticeKey(null);
                setIsRenaming(true);
              }}
            >
              <Pencil size={18} aria-hidden='true' />
            </Button>
            <Button
              type='button'
              variant='outline'
              className={cn(ICON_BUTTON, DANGER_OUTLINE)}
              aria-disabled={inUse ? true : undefined}
              aria-label={t("admin.categories.delete.action", { name: category.name })}
              onClick={requestDelete}
            >
              <Trash2 size={18} aria-hidden='true' />
            </Button>
          </div>
        </>
      )}
      <AlertDialog open={isConfirming} onOpenChange={setIsConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.categories.confirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.categories.confirm.body", { name: category.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.categories.confirm.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>
              {t("admin.categories.confirm.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
