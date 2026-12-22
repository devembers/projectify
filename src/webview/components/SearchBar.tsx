import { useRef } from 'react';

interface SearchBarProps {
  remote: boolean;
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ remote, value, onChange }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="search-bar">
      <span className="search-bar__icon">
        <span className="codicon codicon-search" />
      </span>
      <input
        ref={inputRef}
        className="search-bar__input"
        type="text"
        aria-label={remote ? 'Search hosts' : 'Search projects'}
        placeholder={remote ? 'Search hosts' : 'Search projects'}
        title={remote ? 'Find by alias, host or user' : 'Search by name, path, tag, host or group'}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onChange('');
        }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {!value && <kbd aria-hidden="true">/</kbd>}
      {value && (
        <button
          className="icon-button search-bar__clear"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          title="Clear search"
        >
          <span className="codicon codicon-close" />
        </button>
      )}
    </div>
  );
}
