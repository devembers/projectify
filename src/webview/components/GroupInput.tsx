import { useMemo, useRef, useState } from 'react';
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from '@/components/ui/autocomplete';

interface GroupInputProps {
  value: string;
  onChange: (value: string) => void;
  existingGroups: string[];
  placeholder?: string;
  onSubmit?: () => void;
}

export function GroupInput({ value, onChange, existingGroups, placeholder, onSubmit }: GroupInputProps) {
  const [open, setOpen] = useState(false);
  const highlighted = useRef<string | undefined>(undefined);

  const filteredGroups = useMemo(() => {
    if (!value.trim()) return existingGroups;
    const lower = value.toLowerCase();
    return existingGroups.filter((g) => g.toLowerCase().includes(lower) && g.toLowerCase() !== lower);
  }, [value, existingGroups]);

  const showSuggestions = open && filteredGroups.length > 0;

  return (
    <Autocomplete
      items={filteredGroups}
      mode="none"
      value={value}
      onValueChange={(next, details) => {
        onChange(next);
        setOpen(details.reason !== 'item-press');
      }}
      open={showSuggestions}
      onOpenChange={setOpen}
      highlightItemOnHover={false}
      onItemHighlighted={(item) => {
        highlighted.current = item;
      }}
    >
      <AutocompleteInput
        aria-label="Group"
        id="group"
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !(showSuggestions && highlighted.current)) {
            e.preventDefault();
            onSubmit?.();
          } else if (e.key === 'Escape' && !showSuggestions) {
            // Escape closes the panel here. Base UI would clear the field.
            e.preventBaseUIHandler();
          }
        }}
      />
      <AutocompleteContent>
        <AutocompleteList>
          {(group: string) => (
            <AutocompleteItem key={group} value={group}>
              {group}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}
