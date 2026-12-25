import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from '@/components/ui/autocomplete';
import { postMessage, onMessage } from '../vscodeApi.js';
import { Hint } from './Hint.js';

interface PathInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
}

export function PathInput({ value, onChange, placeholder, onSubmit }: PathInputProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const highlighted = useRef<string | undefined>(undefined);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestIdRef = useRef(0);

  // Listen for path completion responses
  useEffect(() => {
    return onMessage((msg) => {
      if (msg.type === 'state:pathCompletions') {
        // Discard stale responses
        if (msg.requestId === requestIdRef.current) {
          setSuggestions(msg.suggestions);
        }
      }
    });
  }, []);

  const requestCompletions = useCallback((input: string, delay = 300) => {
    clearTimeout(debounceRef.current);
    const id = ++requestIdRef.current;
    setSuggestions([]);
    if (!input) return;
    debounceRef.current = setTimeout(() => {
      postMessage({ type: 'action:completePath', input, requestId: id });
    }, delay);
  }, []);

  // Clean up debounce timer on unmount
  useEffect(() => {
    return () => clearTimeout(debounceRef.current);
  }, []);

  const showSuggestions = focused && suggestions.length > 0;

  /** Extract the last directory name from a full path for display */
  const displayName = (fullPath: string) => {
    const trimmed = fullPath.replace(/\/+$/, '');
    return trimmed.split('/').pop() || fullPath;
  };

  return (
    <Autocomplete
      items={suggestions}
      mode="none"
      value={value}
      onValueChange={(next, details) => {
        onChange(next);
        requestCompletions(next, details.reason === 'item-press' ? 0 : 300);
      }}
      open={showSuggestions}
      onOpenChange={(open, details) => {
        if (!open && details.reason === 'escape-key') requestCompletions('');
      }}
      highlightItemOnHover={false}
      onItemHighlighted={(item) => {
        highlighted.current = item;
      }}
    >
      <AutocompleteInput
        id="folderPath"
        autoFocus
        aria-label="Folder path"
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          requestCompletions('');
        }}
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
          {(path: string) => (
            <Hint key={path} text={path}>
              <AutocompleteItem value={path} aria-label={path}>
                <span aria-hidden="true" className="codicon codicon-folder" />
                <span className="truncate">{displayName(path)}</span>
              </AutocompleteItem>
            </Hint>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}
