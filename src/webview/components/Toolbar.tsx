import type { ViewMode } from '../App.js';
import type { WebViewConfig } from '../../shared/protocol.js';
import type { Scope } from '../utils/projectHelpers.js';
import { SearchBar } from './SearchBar.js';
import { IconButton } from './IconButton.js';
import { postMessage } from '../vscodeApi.js';

interface ToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  config: WebViewConfig;
  onAddProject: () => void;
  allCollapsed: boolean;
  onToggleAllGroups?: () => void;
  showRemoteTab: boolean;
  scope: Scope;
  onScopeChange: (scope: Scope) => void;
  counts: Record<Scope, number>;
  compact: boolean;
  onToggleCompact: () => void;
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
  config,
  onAddProject,
  allCollapsed,
  onToggleAllGroups,
  showRemoteTab,
  scope,
  onScopeChange,
  counts,
  compact,
  onToggleCompact,
}: ToolbarProps) {
  const byName = config.sortBy === 'name';
  const remote = viewMode === 'remote';
  return (
    <div className="toolbar">
      <nav className="toolbar-tabs" aria-label="Project views">
        {tabs
          .filter(({ mode }) => mode !== 'remote' || showRemoteTab)
          .map(({ mode, label, icon }) => (
            <button
              key={mode}
              title={label}
              aria-label={label}
              aria-pressed={viewMode === mode}
              className={`toolbar-tab ${viewMode === mode ? 'toolbar-tab--active' : ''}`}
              onClick={() => onViewModeChange(mode)}
            >
              <span className={`codicon codicon-${icon}`} />
              <span>{label}</span>
            </button>
          ))}
        <IconButton icon="add" title="Add Project" onClick={onAddProject} />
      </nav>
      <div className="toolbar-row">
        <SearchBar value={searchQuery} onChange={onSearchChange} remote={remote} />
        {!remote && (
          <>
            <IconButton
              icon={byName ? 'case-sensitive' : 'history'}
              title={byName ? 'Sorted by name · Switch to recent' : 'Sorted by recent · Switch to name'}
              onClick={() =>
                postMessage({
                  type: 'action:updateConfig',
                  key: 'sortBy',
                  value: byName ? 'recency' : 'name',
                })
              }
            />
            <IconButton
              icon={compact ? 'list-flat' : 'list-tree'}
              title={compact ? 'Show project details' : 'Compact rows'}
              onClick={onToggleCompact}
            />
            {viewMode === 'groups' && onToggleAllGroups && (
              <IconButton
                icon={allCollapsed ? 'expand-all' : 'collapse-all'}
                title={allCollapsed ? 'Expand All' : 'Collapse All'}
                onClick={onToggleAllGroups}
              />
            )}
          </>
        )}
      </div>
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
