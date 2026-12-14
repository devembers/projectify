import { useMemo, useState, useRef, useEffect } from 'react';
import type { SSHHost } from '../../types.js';
import { postMessage } from '../vscodeApi.js';

interface ResolvedHost {
  hostname: string;
  user?: string;
  port?: number;
  identityFile?: string;
  aliases: string[];
}

function deduplicateHosts(hosts: SSHHost[]): ResolvedHost[] {
  const map = new Map<string, ResolvedHost>();
  for (const h of hosts) {
    const hostname = h.hostname ?? h.host;
    const key = `${h.user ?? ''}@${hostname}:${h.port ?? 22}`;
    const existing = map.get(key);
    if (existing) {
      existing.aliases.push(h.host);
    } else {
      map.set(key, {
        hostname,
        user: h.user,
        port: h.port,
        identityFile: h.identityFile,
        aliases: [h.host],
      });
    }
  }
  return Array.from(map.values());
}

interface RemoteViewProps {
  query: string;
  sshHosts: SSHHost[];
  remotePaths: Record<string, string>;
}

export function RemoteView({ sshHosts, remotePaths, query }: RemoteViewProps) {
  const hosts = useMemo(
    () =>
      deduplicateHosts(sshHosts).filter((h) =>
        [h.hostname, h.user, ...h.aliases, remotePaths[h.aliases[0]]]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [sshHosts, query, remotePaths],
  );
  const [editingHost, setEditingHost] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingHost && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingHost]);

  const handleConnect = (alias: string) => {
    postMessage({ type: 'action:connectRemoteHost', host: alias });
  };

  const startEditing = (alias: string, currentPath: string) => {
    setEditingHost(alias);
    setEditValue(currentPath);
  };

  const saveEdit = () => {
    if (editingHost) {
      postMessage({ type: 'action:setRemotePath', host: editingHost, path: editValue.trim() });
      setEditingHost(null);
    }
  };

  const cancelEdit = () => {
    setEditingHost(null);
  };

  if (hosts.length === 0) {
    return (
      <div className="remote-view">
        <div className="remote-view__empty">
          <span className="codicon codicon-info" /> No matching hosts
        </div>
      </div>
    );
  }

  return (
    <div className="remote-view">
      <div className="remote-view__host-list">
        {hosts.map((h) => {
          const primaryAlias = h.aliases[0];
          const showPort = h.port != null && h.port !== 22;
          const storedPath = remotePaths[primaryAlias];
          const derivedPath = h.user ? `/home/${h.user}` : null;
          const displayPath = storedPath ?? derivedPath ?? '/';
          const isWarning = !storedPath && !derivedPath;
          const isEditing = editingHost === primaryAlias;

          return (
            <article key={primaryAlias} className="remote-view__card">
              <button
                data-navigate
                className="remote-view__card-header"
                onClick={() => handleConnect(primaryAlias)}
                title={`Connect to ${primaryAlias}`}
              >
                <span className="codicon codicon-remote" />
                <span className="remote-view__card-title">{h.aliases.join(', ')}</span>
                <span className="codicon codicon-arrow-right" />
              </button>
              <dl className="remote-view__card-details">
                <dt>Host</dt>
                <dd>
                  {h.user ? `${h.user}@${h.hostname}` : h.hostname}
                  {showPort ? `:${h.port}` : ''}
                </dd>
                {h.identityFile && (
                  <>
                    <dt>Key</dt>
                    <dd>{h.identityFile.replace(/^.*\//, '')}</dd>
                  </>
                )}
              </dl>
              {isEditing ? (
                <input
                  ref={inputRef}
                  aria-label={`Path for ${primaryAlias}`}
                  className="remote-view__path-input"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveEdit();
                    if (e.key === 'Escape') cancelEdit();
                  }}
                  onBlur={saveEdit}
                />
              ) : (
                <button
                  className={`remote-view__card-path${isWarning ? ' remote-view__card-path--warning' : ''}`}
                  title={`Edit path for ${primaryAlias}`}
                  onClick={() => startEditing(primaryAlias, displayPath)}
                >
                  {isWarning && <span className="codicon codicon-warning" />}
                  Opens <code>{displayPath}</code>
                  <span className="remote-view__edit-icon codicon codicon-edit" />
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
