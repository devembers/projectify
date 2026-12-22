import { useMemo, useState } from 'react';
import type { SSHHost } from '../../types.js';
import { remotePath } from '../../shared/location.js';
import { postMessage } from '../vscodeApi.js';
import { connections, hostLabel, hostPath, matchesHost, type Connection } from '../utils/hosts.js';
import { IconButton } from './IconButton.js';
import { ConfirmDialog } from './ConfirmDialog.js';

interface RemoteViewProps {
  query: string;
  sshHosts: SSHHost[];
  remotePaths: Record<string, string>;
  removedHosts: string[];
  onClear: () => void;
  onAdd: (host: SSHHost) => void;
}

export function RemoteView({
  sshHosts,
  remotePaths,
  removedHosts,
  query,
  onClear,
  onAdd,
}: RemoteViewProps) {
  const [showRemoved, setShowRemoved] = useState(false);
  const [active, removed] = useMemo(() => {
    const hidden = new Set(removedHosts);
    return [
      connections(sshHosts.filter((h) => !hidden.has(h.host))),
      connections(sshHosts.filter((h) => hidden.has(h.host))),
    ];
  }, [sshHosts, removedHosts]);
  const restoring = showRemoved && removed.length > 0;
  const matches = (restoring ? removed : active).filter((h) =>
    matchesHost(h, hostPath(h, remotePaths), query),
  );
  const editConfig = () => postMessage({ type: 'action:editSshConfig' });

  if (!sshHosts.length) {
    return (
      <div className="empty-state">
        <span className="empty-state__icon codicon codicon-remote" />
        <h2 className="empty-state__title">No SSH connections</h2>
        <p className="empty-state__desc">
          Add a host to <code>~/.ssh/config</code> to connect from here.
        </p>
        <button className="panel-btn panel-btn--primary" onClick={editConfig}>
          Open SSH config
        </button>
      </div>
    );
  }

  return (
    <div className="remote-view">
      <div className="remote-view__toolbar">
        <div className="scopes" role="group" aria-label="Show SSH connections">
          <button aria-pressed={!restoring} onClick={() => setShowRemoved(false)}>
            Hosts <span>{active.length}</span>
          </button>
          {removed.length > 0 && (
            <button aria-pressed={restoring} onClick={() => setShowRemoved(true)}>
              Removed <span>{removed.length}</span>
            </button>
          )}
        </div>
        <IconButton title="Open SSH config" icon="go-to-file" onClick={editConfig} />
      </div>
      {!matches.length && (
        <div className="project-list--empty" role="status">
          {query.trim() ? (
            <>
              <span className="codicon codicon-search-stop" />
              No matching hosts<button onClick={onClear}>Clear search</button>
            </>
          ) : (
            <>
              <span className="codicon codicon-remote" />
              All connections removed
              <button onClick={() => setShowRemoved(true)}>View removed connections</button>
            </>
          )}
        </div>
      )}
      <div className="remote-view__host-list">
        {matches.map((host) => (
          <RemoteCard
            key={host.host}
            host={host}
            path={hostPath(host, remotePaths)}
            hasOverride={Object.hasOwn(remotePaths, host.host)}
            removed={restoring}
            onAdd={() => onAdd(host)}
          />
        ))}
      </div>
    </div>
  );
}

function RemoteCard({
  host,
  path,
  hasOverride,
  removed,
  onAdd,
}: {
  host: Connection;
  path: string;
  hasOverride: boolean;
  removed: boolean;
  onAdd: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const alias = host.host;
  const name = host.aliases.join(', ');
  const invalid = !!editing?.trim() && !editing.trim().startsWith('/');
  const savePath = (value: string) => {
    postMessage({ type: 'action:setRemotePath', host: alias, path: value.trim() });
    setEditing(null);
  };
  const toggleRemoved = () => {
    postMessage({ type: 'action:setHostsRemoved', aliases: host.aliases, removed: !removed });
    setConfirming(false);
  };

  return (
    <article className="remote-view__card">
      <div className="remote-view__heading">
        <span className="codicon codicon-remote" />
        {removed ? (
          <>
            <strong className="remote-view__card-title">{name}</strong>
            <button
              className="text-action"
              title={`Restore ${alias}`}
              data-navigate
              onClick={toggleRemoved}
            >
              Restore
            </button>
          </>
        ) : (
          <>
            <button
              className="remote-view__card-title"
              data-navigate
              title={`Connect to ${alias}`}
              onClick={() => postMessage({ type: 'action:connectRemoteHost', host: alias })}
            >
              <span>{name}</span>
              <span className="codicon codicon-link-external" aria-hidden="true" />
            </button>
            <IconButton icon="add" title={`Add project on ${alias}`} onClick={onAdd} />
            <IconButton
              icon="trash"
              title={`Remove connection ${alias}`}
              danger
              onClick={() => setConfirming(!confirming)}
            />
          </>
        )}
      </div>
      <div className="remote-view__address">{hostLabel(host)}</div>
      {host.identityFile && (
        <div className="remote-view__address" title={host.identityFile}>
          Key · {host.identityFile.split('/').pop()}
        </div>
      )}
      {!removed &&
        (editing !== null ? (
          <div className="remote-view__editor">
            <input
              autoFocus
              onFocus={(e) => e.target.select()}
              aria-label={`Path for ${alias}`}
              aria-invalid={invalid}
              className="panel-input remote-view__path-input"
              placeholder={remotePath(host.user)}
              value={editing}
              onChange={(e) => setEditing(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !invalid) savePath(editing);
                if (e.key === 'Escape') setEditing(null);
              }}
              onBlur={() => {
                if (!invalid && editing.trim() !== path) savePath(editing);
                else setEditing(null);
              }}
            />
            {invalid && <span className="field-error">Start the path with /</span>}
          </div>
        ) : (
          <div className="remote-view__path-row">
            <button
              className="remote-view__card-path"
              title={`Edit path for ${alias}`}
              onClick={() => setEditing(path)}
            >
              <span className={`codicon codicon-${!hasOverride && !host.user ? 'warning' : 'folder'}`} />
              <code>{path}</code>
              <span className="codicon codicon-edit" aria-hidden="true" />
            </button>
            {hasOverride && (
              <IconButton
                icon="discard"
                title={`Reset path for ${alias}`}
                onClick={() => savePath('')}
              />
            )}
          </div>
        ))}
      {confirming && (
        <ConfirmDialog
          message={`Remove ${name} from Projectify? Your SSH config and saved projects will stay unchanged.`}
          confirmLabel="Remove"
          onConfirm={toggleRemoved}
          onCancel={() => setConfirming(false)}
        />
      )}
    </article>
  );
}
