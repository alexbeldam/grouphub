import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface SwitchRowProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function SwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}: SwitchRowProps) {
  return (
    <div className='flex min-h-11 items-center gap-3 rounded-lg px-1 hover:bg-muted'>
      <Label
        htmlFor={id}
        className='flex min-h-11 flex-1 cursor-pointer flex-col items-start justify-center gap-0'
      >
        <span className='text-sm font-medium'>{label}</span>
        {description ? (
          <span className='text-[13px] font-normal text-muted-foreground'>{description}</span>
        ) : null}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </div>
  );
}
