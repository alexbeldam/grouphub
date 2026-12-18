import { Check, ChevronDown, Megaphone } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/components/commons/StatusBadge/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Group } from "@/types/domain";
import { cn } from "@/utils/cn";
import { createGroupFilter, EMPTY_FILTERS } from "@/utils/filterGroups";

const PICKER_ID = "report-group-picker";

interface GroupPickerProps {
  groups: readonly Group[] | null;
  onContinue: (group: Group) => void;
}

export function GroupPicker({ groups, onContinue }: GroupPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Group | null>(null);
  const applyFilter = useMemo(() => createGroupFilter([...(groups ?? [])]), [groups]);
  const visible = applyFilter(query, EMPTY_FILTERS);
  const isAvailable = groups !== null;

  const choose = (group: Group) => {
    setSelected(group);
    setOpen(false);
    setQuery("");
  };

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1.5'>
        <Label htmlFor={PICKER_ID} className='text-sm font-medium'>
          {t("report.footerPick")}
        </Label>
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            setQuery("");
          }}
        >
          <PopoverTrigger asChild>
            <button
              id={PICKER_ID}
              type='button'
              role='combobox'
              aria-expanded={open}
              aria-controls={`${PICKER_ID}-list`}
              disabled={!isAvailable}
              className='flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border-strong bg-card px-3 text-left text-base outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50'
            >
              <span className={cn("truncate", selected === null && "text-muted-foreground")}>
                {selected?.name ?? t("report.footerPlaceholder")}
              </span>
              <ChevronDown size={18} aria-hidden='true' className='shrink-0' />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align='start'
            className='w-(--radix-popover-trigger-width) border-border-strong p-0'
          >
            <Command shouldFilter={false}>
              <CommandInput
                value={query}
                onValueChange={setQuery}
                placeholder={t("report.footerPlaceholder")}
              />
              <CommandList id={`${PICKER_ID}-list`}>
                <CommandEmpty>{t("report.footerEmpty")}</CommandEmpty>
                <CommandGroup>
                  {visible.map((group) => (
                    <CommandItem
                      key={group.id}
                      value={group.id}
                      className='min-h-14 gap-2'
                      onSelect={() => choose(group)}
                    >
                      <span className='flex min-w-0 flex-1 flex-col'>
                        <span className='truncate text-sm font-medium'>{group.name}</span>
                        <span className='truncate text-xs text-muted-foreground'>
                          {group.categories.name}
                        </span>
                      </span>
                      {group.kind === "channel" ? (
                        <span className='inline-flex h-5.5 items-center gap-1 rounded-full border border-border-strong px-2 text-xs font-medium whitespace-nowrap'>
                          <Megaphone size={12} aria-hidden='true' />
                          {t("chip.channel")}
                        </span>
                      ) : (
                        <StatusBadge status={group.status} />
                      )}
                      {selected?.id === group.id ? (
                        <Check size={16} aria-hidden='true' className='shrink-0' />
                      ) : null}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {!isAvailable && (
          <p className='text-[13px] text-muted-foreground'>{t("report.footerUnavailable")}</p>
        )}
      </div>
      <Button
        type='button'
        disabled={selected === null}
        onClick={() => selected !== null && onContinue(selected)}
        className='h-11 w-full px-4.5 font-semibold'
      >
        {t("report.continue")}
      </Button>
    </div>
  );
}
