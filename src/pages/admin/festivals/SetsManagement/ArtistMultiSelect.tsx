import { MultiSelect } from "@/components/ui/multi-select";

interface Artist {
  id: string;
  name: string;
}

interface ArtistMultiSelectProps {
  /** Set by `FormControl`, so the field's label names the picker. */
  id?: string;
  artists: Artist[];
  value: string[];
  onValueChange: (value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function ArtistMultiSelect({
  id,
  artists,
  value,
  onValueChange,
  placeholder = "Select artists...",
  disabled = false,
  className,
}: ArtistMultiSelectProps) {
  return (
    <MultiSelect
      id={id}
      options={artists}
      value={value}
      onValueChange={onValueChange}
      placeholder={placeholder}
      searchPlaceholder="Search artists..."
      emptyMessage="No artists found."
      disabled={disabled}
      className={className}
    />
  );
}
