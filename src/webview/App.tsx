import { useState, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { postMessage, onMessage, getPersistedState, setPersistedState } from './vscodeApi.js';
import type { Project, Tag, SSHHost } from '../types.js';
import type { WebViewConfig, HostToWebviewMessage } from '../shared/protocol.js';
import {
  isActive,
  isCurrent,
  matchesProject,
  sortProjects,
  type Scope,
} from './utils/projectHelpers.js';
import { hostPath } from './utils/hosts.js';
import { Toolbar } from './components/Toolbar.js';
import { ProjectList } from './components/ProjectList.js';
import { EmptyState } from './components/EmptyState.js';
import { TagFilterView } from './components/TagFilterView.js';
import { AddProjectPanel } from './components/AddProjectPanel.js';
import { ProjectConfigPanel } from './components/ProjectConfigPanel.js';
import { RemoteView } from './components/RemoteView.js';

export type ViewMode = 'groups' | 'tags' | 'remote';

interface PersistedState {
  compact: boolean;
  viewMode: ViewMode;
  searchQuery: string;
  collapsedGroups: string[];
  selectedFilterTags: string[];
}

const DEFAULT_CONFIG: WebViewConfig = {
  sortBy: 'name',
  dense: false,
  uppercaseHeaders: false,
  modern: true,
};

export function App() {
  const persisted = getPersistedState<PersistedState>();

  const [initialized, setInitialized] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [config, setConfig] = useState<WebViewConfig>(DEFAULT_CONFIG);
  const [currentProjectPath, setCurrentProjectPath] = useState<string | null>(null);
  const [activeProjectPaths, setActiveProjectPaths] = useState<string[]>([]);
  const [sshHosts, setSshHosts] = useState<SSHHost[]>([]);
  const [remotePaths, setRemotePaths] = useState<Record<string, string>>({});

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = persisted?.viewMode as string | undefined;
    if (saved === 'groups' || saved === 'tags' || saved === 'remote') return saved;
    return 'groups';
  });
  const [compact, setCompact] = useState(persisted?.compact ?? false);
  const [scope, setScope] = useState<Scope>('all');
  const [hostQuery, setHostQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState(persisted?.searchQuery ?? '');
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>(persisted?.collapsedGroups ?? []);
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>(
    persisted?.selectedFilterTags ?? [],
  );
  const [removedHosts, setRemovedHosts] = useState<string[]>([]);
  const [addPanel, setAddPanel] = useState<{ host?: string; path?: string } | null>(null);
  const [configuringProjectId, setConfiguringProjectId] = useState<string | null>(null);
  const [browsedPath, setBrowsedPath] = useState<string | null>(null);

  // Persist UI state across tab switches
  useEffect(() => {
    setPersistedState<PersistedState>({
      compact,
      viewMode,
      searchQuery,
      collapsedGroups,
      selectedFilterTags,
    });
  }, [compact, viewMode, searchQuery, collapsedGroups, selectedFilterTags]);

  useEffect(() => {
    if (initialized) {
      setSelectedFilterTags((selected) =>
        selected.filter((name) => tags.some((tag) => tag.name === name)),
      );
    }
  }, [initialized, tags]);

  // Listen for messages from extension host
  useEffect(() => {
    let gotInit = false;

    const dispose = onMessage((msg: HostToWebviewMessage) => {
      switch (msg.type) {
        case 'state:init':
          gotInit = true;
          setInitialized(true);
          setProjects(msg.projects);
          setTags(msg.tags);
          setConfig(msg.config);
          setCurrentProjectPath(msg.currentProjectPath);
          setActiveProjectPaths(msg.activeProjectPaths);
          setSshHosts(msg.sshHosts);
          setRemotePaths(msg.remotePaths);
          setRemovedHosts(msg.removedHosts ?? []);
          break;
        case 'state:projects':
          setProjects(msg.projects);
          setCurrentProjectPath(msg.currentProjectPath);
          break;
        case 'state:tags':
          setTags(msg.tags);
          break;
        case 'state:config':
          setConfig(msg.config);
          break;
        case 'state:activeProjects':
          setActiveProjectPaths(msg.activeProjectPaths);
          break;
        case 'state:sshHosts':
          setSshHosts(msg.hosts);
          break;
        case 'state:remotePaths':
          setRemotePaths(msg.remotePaths);
          setRemovedHosts(msg.removedHosts ?? []);
          break;
        case 'state:browsedPath':
          setBrowsedPath(msg.path);
          break;
        case 'action:setCompact':
          setCompact(msg.compact);
          break;
      }
    });

    // Signal readiness to extension host, retry if no response
    postMessage({ type: 'action:ready' });
    const retryTimer = setInterval(() => {
      if (!gotInit) {
        postMessage({ type: 'action:ready' });
      }
    }, 1000);

    return () => {
      clearInterval(retryTimer);
      dispose();
    };
  }, []);

  // Collect all group paths for collapse/expand all
  const allGroupPaths = useMemo(() => {
    const paths = new Set<string>();
    if (projects.some((p) => p.isFavorite)) {
      paths.add('__favorites__');
    }
    for (const p of projects) {
      if (p.group) {
        const segments = p.group.split('/').filter(Boolean);
        let current = '';
        for (const seg of segments) {
          current = current ? `${current}/${seg}` : seg;
          paths.add(current);
        }
      }
    }
    return Array.from(paths);
  }, [projects]);

  const toggleGroup = useCallback(
    (groupName: string, recursive?: boolean) => {
      setCollapsedGroups((prev) => {
        const isCollapsed = prev.includes(groupName);
        if (recursive) {
          const related = allGroupPaths.filter((p) => p === groupName || p.startsWith(groupName + '/'));
          if (isCollapsed) {
            return prev.filter((g) => !related.includes(g));
          } else {
            return [...new Set([...prev, ...related])];
          }
        }
        return isCollapsed ? prev.filter((g) => g !== groupName) : [...prev, groupName];
      });
    },
    [allGroupPaths],
  );

  const allCollapsed =
    allGroupPaths.length > 0 && allGroupPaths.every((p) => collapsedGroups.includes(p));

  useEffect(
    () =>
      onMessage((msg) => {
        if (msg.type === 'action:collapseGroups') {
          setCollapsedGroups(msg.collapsed ? allGroupPaths : []);
        } else if (msg.type === 'action:showAddPanel') {
          setConfiguringProjectId(null);
          setAddPanel(viewMode === 'remote' ? { host: '' } : {});
        }
      }),
    [allGroupPaths, viewMode],
  );

  const handleConfigure = useCallback((projectId: string) => {
    setConfiguringProjectId(projectId);
  }, []);

  const handleCloseConfig = useCallback(() => {
    setConfiguringProjectId(null);
  }, []);

  const handleCloseAddPanel = useCallback(() => {
    setAddPanel(null);
    setBrowsedPath(null);
  }, []);

  const availableHosts = useMemo(() => {
    const seen = new Set(removedHosts);
    return sshHosts.filter((h) => {
      if (seen.has(h.host)) return false;
      seen.add(h.host);
      return true;
    });
  }, [sshHosts, removedHosts]);

  // Match both legacy projects saved by hostname and projects saved by alias.
  const remoteAliasMap = useMemo(() => {
    const aliases: Record<string, string[]> = Object.create(null);
    for (const { host, hostname } of sshHosts) {
      if (!hostname || hostname === host) continue;
      (aliases[hostname] ??= []).push(host);
      (aliases[host] ??= []).push(hostname);
    }
    return aliases;
  }, [sshHosts]);

  const scopes = useMemo(
    () => ({
      all: projects,
      open: projects.filter((p) => isCurrent(p, currentProjectPath) || isActive(p, activeProjectPaths)),
      favorites: projects.filter((p) => p.isFavorite),
    }),
    [projects, currentProjectPath, activeProjectPaths],
  );
  const filtered = useMemo(
    () =>
      sortProjects(
        scopes[scope].filter(
          (p) =>
            matchesProject(p, searchQuery, p.remoteHost ? remoteAliasMap[p.remoteHost] : undefined) &&
            (viewMode !== 'tags' ||
              !selectedFilterTags.length ||
              selectedFilterTags.some((tag) => p.tags.includes(tag))),
        ),
        config.sortBy,
      ),
    [scopes, scope, searchQuery, remoteAliasMap, viewMode, selectedFilterTags, config.sortBy],
  );
  const flat = !!searchQuery.trim() || scope !== 'all';
  const resetFilters = () => {
    setSearchQuery('');
    setScope('all');
    if (viewMode === 'tags') setSelectedFilterTags([]);
  };

  // When VS Code first focuses this webview, the active element is the document body.
  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.defaultPrevented)
        return;
      if (
        e.target instanceof Element &&
        e.target.closest('input, textarea, [contenteditable], [role="dialog"], [role="alertdialog"]')
      )
        return;
      const search = document.querySelector<HTMLInputElement>('.search-bar__input');
      if (!search) return;
      e.preventDefault();
      search.focus();
      search.select();
    }
    document.addEventListener('keydown', focusSearch);
    return () => document.removeEventListener('keydown', focusSearch);
  }, []);

  function navigate(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.metaKey || e.ctrlKey) return;
    const target = e.target as HTMLElement;
    const searching = target.matches('.search-bar__input');
    const search = e.currentTarget.querySelector<HTMLInputElement>('.search-bar__input');
    if (!searching && !target.matches('[data-navigate]')) return;
    if (searching && e.key === 'Enter' && viewMode === 'remote' && hostQuery.trim()) {
      e.preventDefault();
      e.currentTarget.querySelector<HTMLButtonElement>('button.remote-view__card-title')?.click();
    }
    if (
      searching &&
      e.key === 'Enter' &&
      viewMode !== 'remote' &&
      searchQuery.trim() &&
      filtered.length
    ) {
      e.preventDefault();
      postMessage({ type: 'action:openProject', projectId: filtered[0].id, newWindow: e.altKey });
    }
    if (e.key === 'Escape' && !searching) search?.focus();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const rows = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-navigate]'));
    const next = rows.indexOf(target) + (e.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) search?.focus();
    else rows[next]?.focus();
  }

  const configuringProject = configuringProjectId
    ? (projects.find((p) => p.id === configuringProjectId) ?? null)
    : null;

  const screen = configuringProject || addPanel ? 'editor' : viewMode;
  const rows =
    (screen === 'groups' || screen === 'tags') && projects.length
      ? compact
        ? 'compact'
        : 'details'
      : null;
  const groups =
    screen === 'groups' && !flat && allGroupPaths.length
      ? allCollapsed
        ? 'collapsed'
        : 'expanded'
      : null;
  useEffect(() => {
    if (initialized) postMessage({ type: 'state:toolbar', screen, rows, groups });
  }, [initialized, screen, rows, groups]);

  // Set these on the root element: popups render in portals outside the app element.
  useLayoutEffect(() => {
    const { classList } = document.documentElement;
    classList.toggle('app--dense', config.dense);
    classList.toggle('app--uppercase', config.uppercaseHeaders);
    classList.toggle('app--classic', config.modern === false);
  }, [config]);
  const appClass = compact ? 'app app--compact' : 'app';

  // Show config panel if a project is being configured
  if (configuringProject) {
    return (
      <div className={appClass}>
        <ProjectConfigPanel
          project={configuringProject}
          tags={tags}
          projects={projects}
          onClose={handleCloseConfig}
        />
      </div>
    );
  }

  // Show add project panel
  if (addPanel) {
    return (
      <div className={appClass}>
        <AddProjectPanel
          sshHosts={availableHosts}
          initialHost={addPanel.host}
          initialPath={addPanel.path}
          onAdded={() => {
            handleCloseAddPanel();
            resetFilters();
            setCollapsedGroups([]);
            setViewMode('groups');
          }}
          browsedPath={browsedPath}
          projects={projects}
          onClose={handleCloseAddPanel}
        />
      </div>
    );
  }

  // Don't show empty state until we've received init from the extension host
  if (!initialized) {
    return <div className={appClass} />;
  }

  const listProps = {
    projects: filtered,
    tags,
    currentProjectPath,
    activeProjectPaths,
    onConfigure: handleConfigure,
    remoteAliasMap,
    resetFilters,
  };
  return (
    <Tabs
      value={viewMode}
      onValueChange={(mode: ViewMode) => setViewMode(mode)}
      className={appClass}
      onKeyDown={navigate}
    >
      <Toolbar
        viewMode={viewMode}
        searchQuery={viewMode === 'remote' ? hostQuery : searchQuery}
        onSearchChange={viewMode === 'remote' ? setHostQuery : setSearchQuery}
        scope={scope}
        onScopeChange={setScope}
        counts={{ all: projects.length, open: scopes.open.length, favorites: scopes.favorites.length }}
      />
      <TabsContent className="app-content" key={viewMode} value={viewMode} tabIndex={-1}>
        {viewMode === 'groups' &&
          (projects.length === 0 ? (
            <EmptyState onAddProject={() => setAddPanel({})} />
          ) : (
            <ProjectList
              {...listProps}
              flat={flat}
              collapsedGroups={collapsedGroups}
              onToggleGroup={toggleGroup}
            />
          ))}
        {viewMode === 'tags' && (
          <TagFilterView
            {...listProps}
            allProjects={projects}
            selectedTags={selectedFilterTags}
            onSelectedTagsChange={setSelectedFilterTags}
          />
        )}
        {viewMode === 'remote' && (
          <RemoteView
            sshHosts={sshHosts}
            remotePaths={remotePaths}
            query={hostQuery}
            removedHosts={removedHosts}
            onClear={() => setHostQuery('')}
            onAdd={(host) => setAddPanel({ host: host.host, path: hostPath(host, remotePaths) })}
          />
        )}
      </TabsContent>
    </Tabs>
  );
}
