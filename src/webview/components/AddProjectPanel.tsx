import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Toggle } from '@/components/ui/toggle';
import type { SSHHost, Project } from '../../types.js';
import { normalizeGroup } from '../../shared/location.js';
import { postMessage } from '../vscodeApi.js';
import { GroupInput } from './GroupInput.js';
import { IconButton } from './IconButton.js';
import { PathInput } from './PathInput.js';
import { locationError, ProjectPanel, ProjectPreview } from './ProjectPanel.js';
import { hostLabel } from '../utils/hosts.js';

interface AddProjectPanelProps {
  sshHosts: SSHHost[];
  initialHost?: string;
  initialPath?: string;
  browsedPath: string | null;
  projects: Project[];
  onClose: () => void;
  onAdded: () => void;
}

type Tab = 'local' | 'ssh';

function prettifyPath(path: string): string {
  const basename = path.trim().split(/[\\/]/).filter(Boolean).pop() || '';
  return basename
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_.]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function AddProjectPanel({
  sshHosts,
  initialHost,
  initialPath,
  browsedPath,
  projects,
  onClose,
  onAdded,
}: AddProjectPanelProps) {
  const [tab, setTab] = useState<Tab>(initialHost === undefined ? 'local' : 'ssh');
  const [localPath, setLocalPath] = useState('');
  const [names, setNames] = useState<Partial<Record<Tab, string>>>({});
  const [host, setHost] = useState(initialHost ?? '');
  const [remotePath, setRemotePath] = useState(initialPath ?? '');
  const [group, setGroup] = useState('');
  const ssh = tab === 'ssh';
  const target = ssh ? host.trim() : undefined;
  const path = (ssh ? remotePath : localPath).trim();
  const name = names[tab] ?? prettifyPath(path);
  const error = locationError(projects, path, target);
  const canAdd = !!path && (!ssh || !!target) && !error;
  const existingGroups = Array.from(new Set(projects.flatMap((p) => (p.group ? [p.group] : [])))).sort();

  useEffect(() => {
    if (browsedPath) setLocalPath(browsedPath);
  }, [browsedPath]);

  function submit() {
    if (!canAdd) return;
    const fields = { name: name.trim() || undefined, group: normalizeGroup(group) || undefined };
    if (target) postMessage({ type: 'action:addSshProject', host: target, remotePath: path, ...fields });
    else postMessage({ type: 'action:addLocalProject', path, ...fields });
    onAdded();
  }

  return (
    <ProjectPanel
      title="Add Project"
      submit={ssh ? 'Add SSH Project' : 'Add Project'}
      disabled={!canAdd}
      onClose={onClose}
      onSubmit={submit}
    >
      <Tabs className="gap-(--section-gap)" value={tab} onValueChange={(next: Tab) => setTab(next)}>
        <TabsList aria-label="Project type">
          <TabsTrigger value="local" className="flex-1 rounded-md">
            <span aria-hidden="true" className="codicon codicon-folder" /> Local
          </TabsTrigger>
          <TabsTrigger value="ssh" className="flex-1 rounded-md">
            <span aria-hidden="true" className="codicon codicon-remote" /> SSH
          </TabsTrigger>
        </TabsList>
        <div className="project-config__section">
          <h3 className="project-config__section-title">Location</h3>
          <TabsContent value="ssh" tabIndex={-1} className="project-config__section">
            <div className="project-config__field">
              <Label htmlFor="sshHost">SSH host</Label>
              <Input
                autoFocus
                id="sshHost"
                placeholder="Alias or hostname"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
              />
              {sshHosts.length > 0 && (
                <div className="add-panel__host-list" role="group" aria-label="SSH config hosts">
                  {sshHosts
                    .filter(
                      (h) =>
                        !host.trim() ||
                        [h.host, hostLabel(h)]
                          .join(' ')
                          .toLowerCase()
                          .includes(host.trim().toLowerCase()),
                    )
                    .map((h) => (
                      <Toggle
                        key={h.host}
                        variant="row"
                        size="lg"
                        className="add-panel__host"
                        pressed={target === h.host}
                        onPressedChange={() => {
                          setHost(h.host);
                          document.getElementById('remotePath')?.focus();
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className={`codicon codicon-${target === h.host ? 'check' : 'remote'}`}
                        />
                        <span>{h.host}</span>
                        {hostLabel(h) !== h.host && <small>{hostLabel(h)}</small>}
                      </Toggle>
                    ))}
                </div>
              )}
              <span className="project-config__hint">
                Use an SSH alias to keep its user, port and key settings.
              </span>
            </div>
            <div className="project-config__field">
              <Label htmlFor="remotePath">Remote path</Label>
              <Input
                id="remotePath"
                placeholder="/home/user/project"
                value={remotePath}
                onChange={(e) => setRemotePath(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
              />
            </div>
          </TabsContent>
          <TabsContent value="local" tabIndex={-1} className="project-config__field">
            <Label htmlFor="folderPath">Folder path</Label>
            <div className="add-panel__input-row">
              <PathInput
                placeholder="/path/to/project"
                value={localPath}
                onChange={setLocalPath}
                onSubmit={submit}
              />
              <IconButton
                variant="secondary"
                icon="folder-opened"
                title="Browse"
                className="h-auto w-auto px-(--space-md)"
                onClick={() => postMessage({ type: 'action:browseLocalFolder' })}
              />
            </div>
          </TabsContent>
          {error && (
            <div className="field-error" role="alert">
              {error}
            </div>
          )}
        </div>
      </Tabs>
      <div className="project-config__section">
        <h3 className="project-config__section-title">Organization</h3>
        <div className="project-config__field">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            placeholder="Project display name"
            value={name}
            aria-label="Project name"
            onChange={(e) => setNames({ ...names, [tab]: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>
        <div className="project-config__field">
          <Label htmlFor="group">Group</Label>
          <GroupInput
            placeholder="Work/Frontend"
            value={group}
            onChange={setGroup}
            existingGroups={existingGroups}
            onSubmit={submit}
          />
          <span className="project-config__hint">Use / to create nested groups</span>
        </div>
      </div>
      {path && (
        <ProjectPreview
          name={name || prettifyPath(path) || target || path}
          group={normalizeGroup(group)}
        />
      )}
    </ProjectPanel>
  );
}
