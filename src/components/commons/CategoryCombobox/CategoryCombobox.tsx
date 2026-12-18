import { Check, ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FieldError } from "@/components/commons/FieldError/FieldError";
import { Label } from "@/components/ui/label";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { CategoryChoice } from "@/types/domain";
import { cn } from "@/utils/cn";
import { categoryNameField } from "@/utils/formRules";
import { findCategoryBySlug, slugify, type NamedCategory } from "@/utils/slugify";

interface CategoryComboboxProps {
  id: string;
  categories: readonly NamedCategory[];
  value: CategoryChoice | null;
  onChange: (choice: CategoryChoice) => void;
  disabled?: boolean;
  error?: string;
}

function labelOf(choice: CategoryChoice | null, categories: readonly NamedCategory[]) {
  if (choice === null) {
    return null;
  }
  if (choice.kind === "new") {
    return choice.name;
  }
  return categories.find((category) => category.id === choice.categoryId)?.name ?? null;
}

export function CategoryCombobox({
  id,
  categories,
  value,
  onChange,
  disabled = false,
  error,
}: CategoryComboboxProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedLabel = labelOf(value, categories);
  const querySlug = slugify(query);
  const visible = categories.filter((category) => slugify(category.name).includes(querySlug));
  const proposedName = query.trim();
  const canCreate =
    categoryNameField.safeParse(proposedName).success &&
    findCategoryBySlug(categories, proposedName) === undefined;
  const errorId = `${id}-error`;

  const choose = (choice: CategoryChoice) => {
    onChange(choice);
    setOpen(false);
    setQuery("");
  };

  return (
    <div className='flex flex-col gap-1.5'>
      <Label id={`${id}-label`} htmlFor={id} className='text-sm font-medium'>
        {t("fields.category")}
      </Label>
      <Popover
        modal
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setQuery("");
        }}
      >
        <PopoverTrigger asChild>
          <button
            id={id}
            type='button'
            role='combobox'
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-invalid={error !== undefined}
            aria-describedby={errorId}
            disabled={disabled}
            className={cn(
              "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border-strong bg-card px-3 text-left text-base outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50",
              error && "border-status-danger",
            )}
          >
            <span className={cn("truncate", selectedLabel === null && "text-muted-foreground")}>
              {selectedLabel ?? t("fields.categoryPlaceholder")}
            </span>
            <ChevronDown size={18} aria-hidden='true' className='shrink-0' />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align='start'
          collisionPadding={8}
          className='max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) overflow-hidden border-border-strong p-0'
        >
          <Command shouldFilter={false}>
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder={t("fields.categorySearch")}
            />
            <CommandList
              id={`${id}-list`}
              className='max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3.5rem))]'
            >
              <CommandGroup>
                {visible.map((category) => (
                  <CommandItem
                    key={category.id}
                    value={category.id}
                    className='min-h-11'
                    onSelect={() => choose({ kind: "existing", categoryId: category.id })}
                  >
                    {category.name}
                    {value?.kind === "existing" && value.categoryId === category.id ? (
                      <Check size={16} aria-hidden='true' className='ml-auto' />
                    ) : null}
                  </CommandItem>
                ))}
                {canCreate ? (
                  <CommandItem
                    value={`create-${proposedName}`}
                    className='min-h-11 font-medium text-accent-foreground'
                    onSelect={() => choose({ kind: "new", name: proposedName })}
                  >
                    <Plus size={16} aria-hidden='true' />
                    {t("fields.categoryCreate", { name: proposedName })}
                  </CommandItem>
                ) : null}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
