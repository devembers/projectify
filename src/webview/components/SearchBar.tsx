import { useRef } from 'react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { Kbd } from '@/components/ui/kbd';
import { Hint } from './Hint.js';

interface SearchBarProps {
  remote: boolean;
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ remote, value, onChange }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const label = remote ? 'Search hosts' : 'Search projects';

  return (
    <InputGroup>
      <InputGroupAddon>
        <span aria-hidden="true" className="codicon codicon-search" />
      </InputGroupAddon>
      <Hint
        hoverOnly
        text={remote ? 'Find by alias, host or user' : 'Search by name, path, tag, host or group'}
      >
        <InputGroupInput
          ref={inputRef}
          className="search-bar__input"
          aria-label={label}
          aria-description={
            remote ? 'Find by alias, host or user' : 'Search by name, path, tag, host or group'
          }
          placeholder={label}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onChange('');
          }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </Hint>
      <InputGroupAddon align="inline-end">
        {value ? (
          <Hint text="Clear search">
            <InputGroupButton
              aria-label="Clear search"
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
            >
              <span aria-hidden="true" className="codicon codicon-close" />
            </InputGroupButton>
          </Hint>
        ) : (
          <Kbd aria-hidden="true" className="mr-(--space-xxs) group-focus-within/input-group:hidden">
            /
          </Kbd>
        )}
      </InputGroupAddon>
    </InputGroup>
  );
}
