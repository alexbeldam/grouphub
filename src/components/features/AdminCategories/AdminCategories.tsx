import { Info, RotateCcw, WifiOff } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AdminCategoryCard } from "@/components/features/AdminCategories/AdminCategoryCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminCategoryList } from "@/hooks/adminCategories";

interface AdminCategoriesProps {
  onSessionExpired: () => void;
}

function CategoriesSkeleton() {
  return (
    <ul aria-busy='true' className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
      {[0, 1, 2].map((index) => (
        <li key={index}>
          <Skeleton className='h-28 w-full rounded-lg' />
        </li>
      ))}
    </ul>
  );
}

export function AdminCategories({ onSessionExpired }: AdminCategoriesProps) {
  const { t } = useTranslation();
  const categories = useAdminCategoryList(onSessionExpired);
  const [vanished, setVanished] = useState<number[]>([]);
  const nextNoticeId = useRef(0);

  const reportVanished = () => {
    nextNoticeId.current += 1;
    const noticeId = nextNoticeId.current;
    setVanished((current) => [...current, noticeId]);
  };

  const dismiss = (noticeId: number) => {
    setVanished((current) => current.filter((id) => id !== noticeId));
  };

  const list = categories.data;

  return (
    <section className='flex w-full flex-col gap-3'>
      {list === undefined ? null : (
        <div className='flex flex-col gap-1'>
          <p aria-live='polite' className='text-[13px] text-muted-foreground'>
            {t("admin.categories.count", { count: list.length })}
          </p>
          <p className='flex items-start gap-1.5 text-[13px] text-muted-foreground'>
            <Info size={14} aria-hidden='true' className='mt-0.5 shrink-0' />
            {t("admin.categories.orderHint")}
          </p>
        </div>
      )}
      {vanished.map((noticeId) => (
        <div
          key={noticeId}
          role='status'
          className='flex items-start gap-2 rounded-lg border border-border bg-muted p-3 text-[13px] text-foreground'
        >
          <Info size={16} aria-hidden='true' className='mt-0.5 shrink-0 text-muted-foreground' />
          <p className='flex-1'>{t("admin.categories.gone")}</p>
          <Button type='button' variant='ghost' className='h-11' onClick={() => dismiss(noticeId)}>
            {t("admin.categories.goneOk")}
          </Button>
        </div>
      ))}
      {categories.isPending ? <CategoriesSkeleton /> : null}
      {categories.isError && list === undefined ? (
        <div
          role='alert'
          className='flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong p-8 text-center'
        >
          <WifiOff size={28} aria-hidden='true' className='text-muted-foreground' />
          <p className='text-lg font-semibold'>{t("admin.categories.loadError.title")}</p>
          <p className='max-w-prose text-sm text-muted-foreground'>
            {t("admin.categories.loadError.body")}
          </p>
          <Button
            type='button'
            onClick={() => void categories.refetch()}
            className='h-11 gap-2 px-4.5 font-semibold'
          >
            <RotateCcw size={16} aria-hidden='true' />
            {t("admin.categories.loadError.retry")}
          </Button>
        </div>
      ) : null}
      {list !== undefined && list.length > 0 ? (
        <ul className='grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3'>
          {list.map((category, index) => (
            <AdminCategoryCard
              key={category.id}
              category={category}
              index={index}
              total={list.length}
              onSessionExpired={onSessionExpired}
              onVanished={reportVanished}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
