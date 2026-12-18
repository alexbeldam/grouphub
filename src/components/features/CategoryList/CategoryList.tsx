import { ChevronDown } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import { useTranslation } from "react-i18next";
import { GroupCard } from "@/components/features/GroupCard/GroupCard";
import { useMediaQuery } from "@/hooks/mediaQuery";
import { Accordion, AccordionContent, AccordionItem } from "@/components/ui/accordion";
import type { CategoryGroups } from "@/utils/groupByCategory";
import type { Group } from "@/types/domain";

interface CategoryListProps {
  categories: CategoryGroups[];
  openIds: string[];
  onOpenChange: (ids: string[]) => void;
  now: Date;
  onSelect: (group: Group) => void;
}

function splitIntoColumns<T>(items: T[], columnCount: number): T[][] {
  const columnSize = Math.ceil(items.length / columnCount);
  return Array.from({ length: columnCount }, (_, index) =>
    items.slice(index * columnSize, (index + 1) * columnSize),
  );
}

export function CategoryList({
  categories,
  openIds,
  onOpenChange,
  now,
  onSelect,
}: CategoryListProps) {
  const { t } = useTranslation();
  const isWide = useMediaQuery("(min-width: 768px)");
  const columns = splitIntoColumns(categories, isWide ? 2 : 1);

  return (
    <Accordion
      type='multiple'
      value={openIds}
      onValueChange={onOpenChange}
      className='flex-row items-start gap-3'
    >
      {columns.map((column, index) => (
        <div key={index} data-column className='flex min-w-0 flex-1 flex-col gap-3'>
          {column.map(({ category, groups: members }) => (
            <AccordionItem
              key={category.id}
              value={category.id}
              className='overflow-hidden rounded-lg border border-border bg-card has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring'
            >
              <AccordionPrimitive.Header asChild>
                <h2 className='flex'>
                  <AccordionPrimitive.Trigger
                    aria-label={t("category.ariaLabel", {
                      name: category.name,
                      count: members.length,
                    })}
                    className='group/trigger flex min-h-13 flex-1 items-center gap-2 px-4 text-left outline-none hover:bg-muted'
                  >
                    <span className='min-w-0 flex-1 truncate text-[15px] leading-5.5 font-semibold'>
                      {category.name} ({members.length})
                    </span>
                    <ChevronDown
                      size={18}
                      aria-hidden='true'
                      className='shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/trigger:rotate-180 motion-reduce:transition-none'
                    />
                  </AccordionPrimitive.Trigger>
                </h2>
              </AccordionPrimitive.Header>
              <AccordionContent className='h-auto border-t border-border p-1'>
                <ul>
                  {members.map((group) => (
                    <GroupCard key={group.id} group={group} now={now} onSelect={onSelect} />
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          ))}
        </div>
      ))}
    </Accordion>
  );
}
