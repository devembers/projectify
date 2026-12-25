import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import type { Project, Tag } from '../../types.js';
import { ProjectCard } from './ProjectCard.js';
import { GroupHeader } from './GroupHeader.js';
import { isCurrent, isActive } from '../utils/projectHelpers.js';
import { postMessage } from '../vscodeApi.js';

export interface ListProps {
  projects: Project[];
  tags: Tag[];
  currentProjectPath: string | null;
  activeProjectPaths: string[];
  onConfigure: (projectId: string) => void;
  remoteAliasMap: Record<string, string[]>;
  resetFilters: () => void;
}

interface ProjectListProps extends ListProps {
  flat: boolean;
  collapsedGroups?: string[];
  onToggleGroup?: (groupName: string, recursive?: boolean) => void;
}

interface GroupTreeNode {
  name: string;
  path: string;
  children: GroupTreeNode[];
  projects: Project[];
}

function buildGroupTree(projects: Project[]): { ungrouped: Project[]; roots: GroupTreeNode[] } {
  const ungrouped: Project[] = [];
  const nodeMap = new Map<string, GroupTreeNode>();

  for (const p of projects) {
    if (!p.group) {
      ungrouped.push(p);
      continue;
    }

    const segments = p.group.split('/').filter(Boolean);
    if (segments.length === 0) {
      ungrouped.push(p);
      continue;
    }

    // Ensure all ancestor nodes exist
    let currentPath = '';
    for (let i = 0; i < segments.length; i++) {
      const parentPath = currentPath;
      currentPath = currentPath ? `${currentPath}/${segments[i]}` : segments[i];

      if (!nodeMap.has(currentPath)) {
        const node: GroupTreeNode = {
          name: segments[i],
          path: currentPath,
          children: [],
          projects: [],
        };
        nodeMap.set(currentPath, node);

        // Link to parent
        if (parentPath) {
          const parent = nodeMap.get(parentPath)!;
          parent.children.push(node);
        }
      }
    }

    // Add project to the leaf node
    const leafPath = segments.join('/');
    nodeMap.get(leafPath)!.projects.push(p);
  }

  // Collect root nodes (depth === 0), sort alphabetically
  const roots = Array.from(nodeMap.values())
    .filter((n) => !n.path.includes('/'))
    .sort((a, b) => a.name.localeCompare(b.name));

  // Sort children recursively
  function sortChildren(node: GroupTreeNode) {
    node.children.sort((a, b) => a.name.localeCompare(b.name));
    for (const child of node.children) {
      sortChildren(child);
    }
  }
  for (const root of roots) {
    sortChildren(root);
  }

  return { ungrouped, roots };
}

function countAllProjects(node: GroupTreeNode): number {
  let count = node.projects.length;
  for (const child of node.children) {
    count += countAllProjects(child);
  }
  return count;
}

export function ProjectList({
  projects,
  tags,
  currentProjectPath,
  activeProjectPaths,
  flat,
  collapsedGroups = [],
  onToggleGroup,
  onConfigure,
  remoteAliasMap,
  resetFilters,
}: ProjectListProps) {
  const favorites = projects.filter((p) => p.isFavorite);
  const { ungrouped, roots } = useMemo(() => buildGroupTree(projects), [projects]);

  if (!projects.length) {
    return (
      <div className="project-list--empty" role="status">
        <span aria-hidden="true" className="codicon codicon-search-stop" />
        No matching projects
        <Button variant="link" size="none" onClick={resetFilters}>
          Clear filters
        </Button>
      </div>
    );
  }

  function renderCard(p: Project) {
    return (
      <ProjectCard
        key={p.id}
        project={p}
        tags={tags}
        showGroup={flat}
        isCurrent={isCurrent(p, currentProjectPath)}
        isActive={isActive(p, activeProjectPaths)}
        onConfigure={onConfigure}
        remoteAliases={p.remoteHost ? (remoteAliasMap[p.remoteHost] ?? []) : []}
      />
    );
  }

  if (flat) {
    return (
      <div className="project-list">
        <div className="result-count" role="status">
          {projects.length} {projects.length === 1 ? 'project' : 'projects'}
        </div>
        {projects.map(renderCard)}
      </div>
    );
  }

  function toggleHandler(path: string) {
    return (_open: boolean, { event }: { event: Event }) =>
      onToggleGroup?.(path, event instanceof MouseEvent && event.altKey);
  }

  function renderGroupNode(node: GroupTreeNode) {
    const collapsed = collapsedGroups.includes(node.path);
    return (
      <Collapsible key={node.path} open={!collapsed} onOpenChange={toggleHandler(node.path)}>
        <GroupHeader
          label={node.name}
          count={countAllProjects(node)}
          collapsed={collapsed}
          onToggle={(recursive) => onToggleGroup?.(node.path, recursive)}
          onRename={(newName) =>
            postMessage({ type: 'action:renameGroup', oldPath: node.path, newName })
          }
        />
        <CollapsibleContent className="tree-branch">
          {node.projects.map(renderCard)}
          {node.children.map(renderGroupNode)}
        </CollapsibleContent>
      </Collapsible>
    );
  }

  const favoritesCollapsed = collapsedGroups.includes('__favorites__');
  return (
    <div className="project-list">
      {favorites.length > 0 && (
        <Collapsible open={!favoritesCollapsed} onOpenChange={toggleHandler('__favorites__')}>
          <GroupHeader
            label="Favorites"
            count={favorites.length}
            collapsed={favoritesCollapsed}
            onToggle={(recursive) => onToggleGroup?.('__favorites__', recursive)}
          />
          <CollapsibleContent className="tree-branch">{favorites.map(renderCard)}</CollapsibleContent>
        </Collapsible>
      )}
      {ungrouped.length > 0 && (
        <div className="project-list__ungrouped">{ungrouped.map(renderCard)}</div>
      )}
      {roots.map(renderGroupNode)}
    </div>
  );
}
