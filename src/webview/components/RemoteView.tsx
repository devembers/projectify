import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { SSHHost } from '../../types.js';
import { remotePath } from '../../shared/location.js';
import { postMessage } from '../vscodeApi.js';
import { connections, hostLabel, hostPath, matchesHost, type Connection } from '../utils/hosts.js';
import { IconButton } from './IconButton.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import { Hint } from './Hint.js';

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
        <span aria-hidden="true" className="empty-state__icon codicon codicon-remote" />
        <h2 className="empty-state__title">No SSH connections</h2>
        <p className="empty-state__desc">
          Add a host to <code>~/.ssh/config</code> to connect from here.
        </p>
        <Button onClick={editConfig}>Open SSH config</Button>
      </div>
    );
  }

  return (
    <div className="remote-view">
      <div className="remote-view__toolbar">
        <ToggleGroup
          className="scopes"
          aria-label="Show SSH connections"
          value={[restoring ? 'removed' : 'hosts']}
          onValueChange={([next]) => next && setShowRemoved(next === 'removed')}
        >
          <ToggleGroupItem value="hosts">
            Hosts <span>{active.length}</span>
          </ToggleGroupItem>
          {removed.length > 0 && (
            <ToggleGroupItem value="removed">
              Removed <span>{removed.length}</span>
            </ToggleGroupItem>
          )}
        </ToggleGroup>
        <IconButton title="Open SSH config" icon="go-to-file" onClick={editConfig} />
      </div>
      {!matches.length && (
        <div className="project-list--empty" role="status">
          {query.trim() ? (
            <>
              <span aria-hidden="true" className="codicon codicon-search-stop" />
              No matching hosts
              <Button variant="link" size="none" onClick={onClear}>
                Clear search
              </Button>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="codicon codicon-remote" />
              All connections removed
              <Button variant="link" size="none" onClick={() => setShowRemoved(true)}>
                View removed connections
              </Button>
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
        <span aria-hidden="true" className="codicon codicon-remote" />
        {removed ? (
          <>
            <strong className="remote-view__card-title">{name}</strong>
            <Button
              variant="link"
              size="none"
              className="p-[3px] text-sm"
              aria-label={`Restore ${alias}`}
              data-navigate
              onClick={toggleRemoved}
            >
              Restore
            </Button>
          </>
        ) : (
          <>
            <Hint hoverOnly text={`Connect to ${alias}`}>
              <Button
                variant="row"
                size="none"
                className="remote-view__card-title min-h-(--action-size) min-w-0 flex-1 gap-(--space-xs) text-base hover:text-link"
                data-navigate
                onClick={() => postMessage({ type: 'action:connectRemoteHost', host: alias })}
              >
                <span>{name}</span>
                <span aria-hidden="true" className="codicon codicon-link-external" />
              </Button>
            </Hint>
            <IconButton icon="add" title={`Add project on ${alias}`} onClick={onAdd} />
            <IconButton
              icon="trash"
              title={`Remove connection ${alias}`}
              danger
              onClick={() => setConfirming(true)}
            />
          </>
        )}
      </div>
      <div className="remote-view__address">{hostLabel(host)}</div>
      {host.identityFile && (
        <div className="remote-view__address">
          <Hint text={host.identityFile}>
            <span tabIndex={0}>Key · {host.identityFile.split('/').pop()}</span>
          </Hint>
        </div>
      )}
      {!removed &&
        (editing !== null ? (
          <div className="remote-view__editor">
            <Input
              autoFocus
              onFocus={(e) => e.target.select()}
              aria-label={`Path for ${alias}`}
              aria-invalid={invalid}
              className="font-mono"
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
            <Hint text={`Edit path for ${alias}`}>
              <Button
                variant="row"
                size="none"
                className="remote-view__card-path min-h-(--action-size) min-w-0 flex-1 gap-(--item-gap) text-sm text-muted-foreground hover:text-link"
                onClick={() => setEditing(path)}
              >
                <span
                  aria-hidden="true"
                  className={`codicon codicon-${!hasOverride && !host.user ? 'warning' : 'folder'}`}
                />
                <code>{path}</code>
                <span aria-hidden="true" className="codicon codicon-edit" />
              </Button>
            </Hint>
            {hasOverride && (
              <IconButton
                icon="discard"
                title={`Reset path for ${alias}`}
                onClick={() => savePath('')}
              />
            )}
          </div>
        ))}
      <ConfirmDialog
        open={confirming}
        title={`Remove ${name} from Projectify?`}
        description="Your SSH config and saved projects will stay unchanged."
        confirmLabel="Remove"
        onConfirm={toggleRemoved}
        onCancel={() => setConfirming(false)}
      />
    </article>
  );
}
