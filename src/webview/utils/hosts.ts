import type { SSHHost } from '../../types.js';
import { remotePath } from '../../shared/location.js';

export function hostLabel(host: SSHHost): string {
  const address = host.hostname || host.host;
  return (
    (host.user ? host.user + '@' : '') + address + (host.port && host.port !== 22 ? ':' + host.port : '')
  );
}

export function hostPath(host: SSHHost, paths: Record<string, string>): string {
  return (Object.hasOwn(paths, host.host) && paths[host.host]) || remotePath(host.user);
}

export interface Connection extends SSHHost {
  aliases: string[];
}

/** Only merge aliases that use the same connection settings. */
export function connections(hosts: SSHHost[]): Connection[] {
  const groups = new Map<string, Connection>();
  const seen = new Set<string>();
  for (const host of hosts) {
    if (seen.has(host.host)) continue;
    seen.add(host.host);
    const key = JSON.stringify([
      host.hostname ?? host.host,
      host.user,
      host.port ?? 22,
      host.identityFile,
      host.options,
    ]);
    const group = groups.get(key);
    if (group) group.aliases.push(host.host);
    else groups.set(key, { ...host, aliases: [host.host] });
  }
  return Array.from(groups.values()).sort((a, b) => a.host.localeCompare(b.host));
}

export function matchesHost(host: Connection, path: string, query: string): boolean {
  const text = [hostLabel(host), ...host.aliases, path].join(' ').toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((term) => text.includes(term));
}
