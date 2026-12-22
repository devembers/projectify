import { locationKey } from '../../shared/location.js';
import type { Project, SortBy } from '../../types.js';

export function sortProjects(projects: Project[], sortBy: SortBy): Project[] {
  const sorted = [...projects];
  sorted.sort((a, b) => {
    // Favorites always first
    if (a.isFavorite !== b.isFavorite) {
      return a.isFavorite ? -1 : 1;
    }
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'recency': {
        const aTime = a.lastOpenedAt ?? 0;
        const bTime = b.lastOpenedAt ?? 0;
        return bTime - aTime;
      }
      default:
        return 0;
    }
  });
  return sorted;
}

export function isCurrent(project: Project, currentPath: string | null): boolean {
  return !!currentPath && locationKey(project) === locationKey({ rootPath: currentPath });
}

export function isActive(project: Project, activePaths: string[]): boolean {
  const key = locationKey(project);
  return activePaths.some((rootPath) => locationKey({ rootPath }) === key);
}

export type Scope = 'all' | 'open' | 'favorites';

/** Match words across fields, including nested groups, paths and SSH aliases. */
export function matchesProject(project: Project, query: string, aliases: string[] = []): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/);
  if (!terms[0]) return true;
  const text = [
    project.name,
    project.rootPath,
    project.group,
    project.remoteHost,
    ...aliases,
    ...project.tags,
  ]
    .join(' ')
    .toLowerCase();
  return terms.every((term) => text.includes(term));
}
