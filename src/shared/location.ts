import type { Project } from '../types.js';

export type Location = Pick<Project, 'rootPath' | 'remoteHost'>;

/** Keep plain local paths compatible with existing active-windows.json entries. */
export function locationKey({ rootPath, remoteHost }: Location): string {
  const path = rootPath.replace(/\\/g, '/').replace(/\/+$/, '') || '/';
  return remoteHost ? `ssh-remote+${remoteHost}${path}` : path;
}

export function displayPath({ rootPath, remoteHost }: Location): string {
  return remoteHost ? `${remoteHost}:${rootPath}` : rootPath;
}

export function normalizeGroup(group: string): string {
  return group
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .join('/');
}

export function validHost(host: string): boolean {
  return !!host && !/[\s/\\?#]/.test(host);
}

export function remotePath(user?: string): string {
  return user ? `/home/${user}` : '/';
}
