import type { ViewMode } from '../App.js';
import type { Scope } from '../utils/projectHelpers.js';
import { SearchBar } from './SearchBar.js';

interface ToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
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
  onViewModeChange,
  searchQuery,
  onSearchChange,
  scope,
  onScopeChange,
  counts,
}: ToolbarProps) {
  const remote = viewMode === 'remote';
  return (
    <div className="toolbar">
      <nav className="toolbar-tabs" aria-label="Project views">
        {tabs.map(({ mode, label, icon }) => (
          <button
            key={mode}
            title={label}
            aria-label={label}
            aria-pressed={viewMode === mode}
            className="toolbar-tab"
            onClick={() => onViewModeChange(mode)}
          >
            <span className={`codicon codicon-${icon}`} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {(remote || counts.all > 0) && (
        <SearchBar value={searchQuery} onChange={onSearchChange} remote={remote} />
      )}
      {!remote && counts.all > 0 && (
        <div className="scopes" role="group" aria-label="Show projects">
          {scopes.map(([value, label]) => (
            <button key={value} aria-pressed={scope === value} onClick={() => onScopeChange(value)}>
              {label} <span>{counts[value]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
