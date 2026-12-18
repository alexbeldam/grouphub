import { GroupDetailBody } from "@/components/features/GroupDetail/GroupDetailBody";
import { ResponsiveModal } from "@/components/features/ResponsiveModal/ResponsiveModal";
import type { ReportPreset } from "@/hooks/report";
import type { Group } from "@/types/domain";

interface GroupDetailProps {
  group: Group | null;
  now: Date;
  onClose: () => void;
  onReport: (group: Group, preset?: ReportPreset) => void;
}

export function GroupDetail({ group, now, onClose, onReport }: GroupDetailProps) {
  const onOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <ResponsiveModal
      open={group !== null}
      onOpenChange={onOpenChange}
      hasDescription={Boolean(group?.description)}
    >
      {(parts) =>
        group && (
          <GroupDetailBody
            key={group.id}
            group={group}
            now={now}
            parts={parts}
            onReport={(preset) => {
              onClose();
              onReport(group, preset);
            }}
          />
        )
      }
    </ResponsiveModal>
  );
}
