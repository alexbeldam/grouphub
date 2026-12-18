import { useTranslation } from "react-i18next";
import { SegmentedToggle } from "@/components/commons/SegmentedToggle/SegmentedToggle";
import { LISTING_KINDS, type ListingKind } from "../../../../supabase/functions/_shared/domain.ts";

interface KindToggleProps {
  value: ListingKind;
  onChange: (kind: ListingKind) => void;
  disabled?: boolean;
}

const LABEL_KEY: Record<ListingKind, string> = {
  group: "fields.kindGroup",
  channel: "fields.kindChannel",
};

export function KindToggle({ value, onChange, disabled = false }: KindToggleProps) {
  const { t } = useTranslation();

  return (
    <SegmentedToggle
      label={t("fields.kind")}
      options={LISTING_KINDS}
      optionLabel={(kind) => t(LABEL_KEY[kind])}
      value={value}
      onChange={onChange}
      disabled={disabled}
    />
  );
}
