import { useState, useMemo, useRef } from 'react';

interface GroupInputProps {
  value: string;
  onChange: (value: string) => void;
  existingGroups: string[];
  className?: string;
  placeholder?: string;
  onSubmit?: () => void;
}

export function GroupInput({
  value,
  onChange,
  existingGroups,
  className,
  placeholder,
  onSubmit,
}: GroupInputProps) {
  const [focused, setFocused] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const listRef = useRef<HTMLDivElement>(null);

  const filteredGroups = useMemo(() => {
    if (!value.trim()) return existingGroups;
    const lower = value.toLowerCase();
    return existingGroups.filter((g) => g.toLowerCase().includes(lower) && g.toLowerCase() !== lower);
  }, [value, existingGroups]);

  const showSuggestions = focused && filteredGroups.length > 0;

  function select(group: string) {
    onChange(group);
    setFocused(false);
    setHighlight(-1);
  }

  return (
    <div className="group-input">
      <input
        aria-label="Group"
        id="group"
        className={className}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setHighlight(-1);
          setFocused(true);
        }}
        onKeyDown={(e) => {
          if (showSuggestions && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            const n = filteredGroups.length;
            const next =
              e.key === 'ArrowDown' ? (highlight + 1) % n : highlight <= 0 ? n - 1 : highlight - 1;
            setHighlight(next);
            listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' });
          } else if (showSuggestions && e.key === 'Escape') {
            e.preventDefault();
            setFocused(false);
          } else if (showSuggestions && e.key === 'Enter' && filteredGroups[highlight]) {
            e.preventDefault();
            select(filteredGroups[highlight]);
          } else if (e.key === 'Enter' && onSubmit) {
            e.preventDefault();
            onSubmit();
          }
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setHighlight(-1);
        }}
      />
      {showSuggestions && (
        <div ref={listRef} className="group-input__suggestions">
          {filteredGroups.map((g, i) => (
            <button
              key={g}
              className="group-input__suggestion"
              tabIndex={-1}
              data-highlighted={highlight === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(g)}
            >
              {g}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
