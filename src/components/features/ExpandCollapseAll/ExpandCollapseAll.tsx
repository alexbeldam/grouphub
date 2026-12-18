import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface ExpandCollapseAllProps {
  visibleCount: number;
  allOpen: boolean;
  onToggle: () => void;
}

export function ExpandCollapseAll({ visibleCount, allOpen, onToggle }: ExpandCollapseAllProps) {
  const { t } = useTranslation();

  if (visibleCount === 0) {
    return null;
  }

  const Icon = allOpen ? ChevronsDownUp : ChevronsUpDown;

  return (
    <Button type='button' variant='ghost' onClick={onToggle} className='h-11 gap-2 px-4'>
      <Icon size={18} aria-hidden='true' />
      {allOpen ? t("directory.collapseAll") : t("directory.expandAll")}
    </Button>
  );
}
