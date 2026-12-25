import type { ViewMode } from '../App.js';
import type { Scope } from '../utils/projectHelpers.js';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Hint } from './Hint.js';
import { SearchBar } from './SearchBar.js';

interface ToolbarProps {
  viewMode: ViewMode;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  scope: Scope;
  onScopeChange: (scope: Scope) => void;
  counts: Record<Scope, number>;
}

const tabs: { mode: ViewMode; label: string; icon: string }[] = [
  { mode: 'groups', label: 'Groups', icon: 'folder' },
  { mode: 'tags', label: 'Tags', icon: 'tag' },
  { mode: 'remote', label: 'Remote', icon: 'remote' },
];
const scopes = [
  ['all', 'All'],
  ['open', 'Open'],
  ['favorites', 'Favorites'],
] as const;

export function Toolbar({
  viewMode,
  searchQuery,
  onSearchChange,
  scope,
  onScopeChange,
  counts,
}: ToolbarProps) {
  const remote = viewMode === 'remote';
  return (
    <div className="toolbar">
      <TabsList aria-label="Project views">
        {tabs.map(({ mode, label, icon }) => (
          <Hint key={mode} text={label}>
            <TabsTrigger
              value={mode}
              aria-label={label}
              className="toolbar-tab [text-transform:var(--heading-transform,none)] max-[270px]:px-(--space-sm) max-[210px]:w-8"
            >
              <span aria-hidden="true" className={`codicon codicon-${icon}`} />
              <span>{label}</span>
            </TabsTrigger>
          </Hint>
        ))}
      </TabsList>
      {(remote || counts.all > 0) && (
        <SearchBar value={searchQuery} onChange={onSearchChange} remote={remote} />
      )}
      {!remote && counts.all > 0 && (
        <ToggleGroup
          className="scopes"
          aria-label="Show projects"
          value={[scope]}
          onValueChange={([next]) => next && onScopeChange(next)}
        >
          {scopes.map(([value, label]) => (
            <ToggleGroupItem key={value} value={value}>
              {label} <span>{counts[value]}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
    </div>
  );
}
