import { useTranslation } from "react-i18next";
import { SegmentedToggle } from "@/components/commons/SegmentedToggle/SegmentedToggle";
import { LINK_CHOICES, type LinkChoice } from "@/utils/reportSchemas";

interface LinkChoiceToggleProps {
  value: LinkChoice;
  onChange: (choice: LinkChoice) => void;
  disabled?: boolean;
}

const LABEL_KEY: Record<LinkChoice, string> = {
  have: "report.haveNewLink",
  dont: "report.dontHaveNewLink",
};

export function LinkChoiceToggle({ value, onChange, disabled = false }: LinkChoiceToggleProps) {
  const { t } = useTranslation();

  return (
    <SegmentedToggle
      label={t("report.newLinkQuestion")}
      options={LINK_CHOICES}
      optionLabel={(choice) => t(LABEL_KEY[choice])}
      value={value}
      onChange={onChange}
      disabled={disabled}
    />
  );
}
