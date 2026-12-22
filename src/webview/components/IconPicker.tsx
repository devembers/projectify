import { useState, useRef, useEffect } from 'react';

import metadata from '@vscode/codicons/dist/metadata.json';

// Use the installed font's catalog so upgrades cannot leave blank or duplicate choices.
const iconsByCategory = new Map<string, string[]>();
const searchTerms = new Map<string, string>();
for (const [name, { category, tags }] of Object.entries(metadata)) {
  if (name === 'blank') continue;
  if (!iconsByCategory.has(category)) iconsByCategory.set(category, []);
  iconsByCategory.get(category)!.push(name);
  searchTerms.set(name, [name, ...tags].join(' ').toLowerCase());
}
const ICON_GROUPS = Array.from(iconsByCategory, ([label, icons]) => ({ label, icons })).sort((a, b) =>
  a.label.localeCompare(b.label),
);
const ALL_ICONS = Array.from(searchTerms.keys());

interface IconPickerProps {
  currentIcon: string | null;
  onSelect: (icon: string | null) => void;
  onClose: () => void;
}

export function IconPicker({ currentIcon, onSelect, onClose }: IconPickerProps) {
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const filtered = search
    ? ALL_ICONS.filter((name) => searchTerms.get(name)?.includes(search.toLowerCase().trim()))
    : null;

  return (
    <div
      className="icon-picker"
      ref={ref}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
        if (event.key === 'Enter' && event.target === inputRef.current && filtered?.length) {
          event.preventDefault();
          onSelect(filtered[0]);
        }
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={inputRef}
        aria-label="Search icons"
        className="icon-picker__search"
        type="text"
        placeholder="Search icons..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {currentIcon && (
        <button className="icon-picker__reset" onClick={() => onSelect(null)}>
          <span className="codicon codicon-discard" /> Reset to default
        </button>
      )}
      <div className="emoji-picker__scroll">
        {filtered ? (
          <div className="icon-picker__grid">
            {filtered.map((name) => (
              <button
                key={name}
                className={`icon-picker__item ${currentIcon === name ? 'icon-picker__item--selected' : ''}`}
                title={name}
                onClick={() => onSelect(name)}
              >
                <span className={`codicon codicon-${name}`} />
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="icon-picker__empty">No icons matching "{search}"</div>
            )}
          </div>
        ) : (
          ICON_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="emoji-picker__group-label">{group.label}</div>
              <div className="icon-picker__grid">
                {group.icons.map((name) => (
                  <button
                    key={name}
                    className={`icon-picker__item ${currentIcon === name ? 'icon-picker__item--selected' : ''}`}
                    title={name}
                    onClick={() => onSelect(name)}
                  >
                    <span className={`codicon codicon-${name}`} />
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
