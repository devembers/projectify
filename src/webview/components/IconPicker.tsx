import { useState } from 'react';
import metadata from '@vscode/codicons/dist/metadata.json';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PopoverContent } from '@/components/ui/popover';
import { Toggle } from '@/components/ui/toggle';
import { Hint } from './Hint.js';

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
}

/** The content of a Popover. It focuses the search field when it opens. */
export function IconPicker(props: IconPickerProps) {
  return (
    <PopoverContent aria-label="Choose an icon">
      <Icons {...props} />
    </PopoverContent>
  );
}

// Mounted only while the popover is open, so each opening starts with an empty search.
function Icons({ currentIcon, onSelect }: IconPickerProps) {
  const [search, setSearch] = useState('');

  const filtered = search
    ? ALL_ICONS.filter((name) => searchTerms.get(name)?.includes(search.toLowerCase().trim()))
    : null;

  const renderIcon = (name: string) => (
    <Hint key={name} text={name}>
      <Toggle
        variant="cell"
        size="icon"
        aria-label={name}
        pressed={currentIcon === name}
        onPressedChange={() => onSelect(name)}
      >
        <span aria-hidden="true" className={`codicon codicon-${name}`} />
      </Toggle>
    </Hint>
  );

  return (
    <>
      <Input
        aria-label="Search icons"
        placeholder="Search icons..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && filtered?.length) {
            e.preventDefault();
            onSelect(filtered[0]);
          }
        }}
      />
      {currentIcon && (
        <Button
          variant="ghost"
          size="sm"
          className="justify-start text-xs"
          onClick={() => onSelect(null)}
        >
          <span aria-hidden="true" className="codicon codicon-discard" /> Reset to default
        </Button>
      )}
      <div className="emoji-picker__scroll">
        {filtered ? (
          <div className="icon-picker__grid">
            {filtered.map(renderIcon)}
            {filtered.length === 0 && (
              <div className="icon-picker__empty">No icons matching "{search}"</div>
            )}
          </div>
        ) : (
          ICON_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="emoji-picker__group-label">{group.label}</div>
              <div className="icon-picker__grid">{group.icons.map(renderIcon)}</div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
