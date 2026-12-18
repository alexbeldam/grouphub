import { Search, X } from "lucide-react";
import type { KeyboardEvent, Ref } from "react";
import { useTranslation } from "react-i18next";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

interface SearchInputProps {
  query: string;
  onQueryChange: (query: string) => void;
  disabled: boolean;
  inputRef: Ref<HTMLInputElement>;
}

export function SearchInput({ query, onQueryChange, disabled, inputRef }: SearchInputProps) {
  const { t } = useTranslation();

  const clearAndBlur = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape") {
      return;
    }

    onQueryChange("");
    event.currentTarget.blur();
  };

  return (
    <InputGroup
      data-disabled={disabled}
      className='h-11 rounded-lg border-border-strong bg-card focus-within:ring-[3px] focus-within:ring-ring/35 data-[disabled=true]:cursor-not-allowed'
    >
      <InputGroupAddon className='group-data-[disabled=true]/input-group:cursor-not-allowed'>
        <Search size={18} aria-hidden='true' />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        type='search'
        value={query}
        disabled={disabled}
        aria-label={t("search.label")}
        placeholder={t("search.placeholder")}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={clearAndBlur}
        className='h-full text-base disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:appearance-none'
      />
      {query !== "" && (
        <InputGroupAddon align='inline-end'>
          <InputGroupButton
            aria-label={t("search.clear")}
            onClick={() => onQueryChange("")}
            className='size-9 hover:bg-muted'
          >
            <X size={16} aria-hidden='true' />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
