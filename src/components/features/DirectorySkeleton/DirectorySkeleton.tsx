import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";

const CATEGORY_COUNT = 4;
const ROWS_PER_CATEGORY = 3;

function SkeletonRow() {
  return (
    <div className='space-y-2 px-4 py-3'>
      <Skeleton className='h-4 w-1/2' />
      <Skeleton className='h-3 w-[85%]' />
    </div>
  );
}

export function DirectorySkeleton() {
  const { t } = useTranslation();

  return (
    <div
      role='status'
      aria-busy='true'
      aria-label={t("directory.loading")}
      className='grid gap-3 md:grid-cols-2 md:items-start'
    >
      {Array.from({ length: CATEGORY_COUNT }, (_, category) => (
        <div
          key={category}
          data-skeleton-category
          className='overflow-hidden rounded-lg border border-border bg-card'
        >
          <div className='flex min-h-13 items-center px-4'>
            <Skeleton className='h-4 w-2/5' />
          </div>
          <div className='border-t border-border p-1'>
            {Array.from({ length: ROWS_PER_CATEGORY }, (_, row) => (
              <SkeletonRow key={row} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
