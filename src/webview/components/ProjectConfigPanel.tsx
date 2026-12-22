import { useState, useMemo, useRef } from 'react';
import type { Project, Tag } from '../../types.js';
import { postMessage } from '../vscodeApi.js';
import { locationError, ProjectPanel, ProjectPreview } from './ProjectPanel.js';
import { normalizeGroup } from '../../shared/location.js';
import type { ActionUpdateProjectConfigMessage } from '../../shared/protocol.js';
import { IconPicker } from './IconPicker.js';
import { EmojiPicker } from './EmojiPicker.js';
import { EnvVarEditor } from './EnvVarEditor.js';
import type { EnvVarDraft } from './EnvVarEditor.js';
import { GroupInput } from './GroupInput.js';
import { TagChip } from './TagChip.js';

interface ProjectConfigPanelProps {
  project: Project;
  tags: Tag[];
  projects: Project[];
  onClose: () => void;
}

export function ProjectConfigPanel({ project, tags, projects, onClose }: ProjectConfigPanelProps) {
  const [name, setName] = useState(project.name);
  const [customIcon, setCustomIcon] = useState<string | null>(project.customIcon ?? null);
  const [emoji, setEmoji] = useState(project.emoji ?? '');
  const [group, setGroup] = useState(project.group ?? '');
  const [selectedTags, setSelectedTags] = useState<string[]>([...project.tags]);
  const [rootPath, setRootPath] = useState(project.rootPath);
  const [remoteHost, setRemoteHost] = useState(project.remoteHost ?? '');
  const [terminalProfile, setTerminalProfile] = useState(project.terminalProfile ?? '');
  const [envVars, setEnvVars] = useState<Record<string, string>>(
    project.envVars ? { ...project.envVars } : {},
  );
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const envVarPendingRef = useRef<EnvVarDraft>({ key: '', value: '' });

  const existingGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const p of projects) {
      if (p.group) groups.add(p.group);
    }
    return Array.from(groups).sort();
  }, [projects]);

  const error = locationError(projects, rootPath.trim(), remoteHost.trim(), project.id);
  const canSave = !!name.trim() && !!rootPath.trim() && !error;
  const handleSave = () => {
    if (!canSave) return;
    const updates: ActionUpdateProjectConfigMessage['updates'] = {};

    if (name.trim() !== project.name) updates.name = name.trim();
    if (customIcon !== (project.customIcon ?? null)) updates.customIcon = customIcon;
    if (emoji !== (project.emoji ?? '')) updates.emoji = emoji || null;
    // Normalize group: strip leading/trailing slashes, collapse empty segments
    const normalizedGroup = normalizeGroup(group) || null;
    if (normalizedGroup !== (project.group ?? null)) updates.group = normalizedGroup;
    if (JSON.stringify(selectedTags) !== JSON.stringify(project.tags)) updates.tags = selectedTags;
    if (rootPath.trim() !== project.rootPath) updates.rootPath = rootPath.trim();
    const normalizedHost = remoteHost.trim() || null;
    if (normalizedHost !== (project.remoteHost ?? null)) updates.remoteHost = normalizedHost;
    if (terminalProfile !== (project.terminalProfile ?? '')) {
      updates.terminalProfile = terminalProfile.trim() || null;
    }
    // Auto-commit any pending env var input
    let finalEnvVars = envVars;
    const pendingKey = envVarPendingRef.current.key.trim();
    if (pendingKey) {
      finalEnvVars = { ...envVars, [pendingKey]: envVarPendingRef.current.value };
    }
    if (JSON.stringify(finalEnvVars) !== JSON.stringify(project.envVars ?? {})) {
      updates.envVars = Object.keys(finalEnvVars).length > 0 ? finalEnvVars : null;
    }

    if (Object.keys(updates).length > 0) {
      postMessage({
        type: 'action:updateProjectConfig',
        projectId: project.id,
        updates,
      });
    }
    onClose();
  };

  const toggleTag = (tagName: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagName) ? prev.filter((t) => t !== tagName) : [...prev, tagName],
    );
  };

  return (
    <ProjectPanel
      title="Configure Project"
      submit="Save"
      disabled={!canSave}
      onClose={onClose}
      onSubmit={handleSave}
    >
      <ProjectPreview
        name={name}
        group={normalizeGroup(group)}
        icon={customIcon}
        emoji={emoji}
        selectedTags={selectedTags}
        tags={tags}
      />
      {/* Identity section */}
      <div className="project-config__section">
        <div className="project-config__section-title">Appearance &amp; organization</div>
        <div className="project-config__field">
          <label htmlFor="name" className="project-config__label">
            Name
          </label>
          <input
            className="panel-input"
            type="text"
            id="name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim()) handleSave();
            }}
          />
        </div>

        <div className="project-config__visuals">
          <div className="project-config__field">
            <label className="project-config__label">Icon</label>
            <div className="project-config__icon-row">
              <button
                className="project-config__icon-btn"
                onClick={() => {
                  setShowIconPicker(!showIconPicker);
                  setShowEmojiPicker(false);
                }}
              >
                <span className={`codicon codicon-${customIcon ?? 'code'}`} />
                <span>{customIcon ?? 'Default'}</span>
              </button>
              {customIcon && (
                <button
                  className="project-config__icon-btn"
                  onClick={() => setCustomIcon(null)}
                  title="Reset to default icon"
                >
                  <span className="codicon codicon-discard" />
                </button>
              )}
            </div>
            {showIconPicker && (
              <div style={{ position: 'relative', zIndex: 20 }}>
                <IconPicker
                  currentIcon={customIcon}
                  onSelect={(icon) => {
                    setCustomIcon(icon);
                    if (icon) setEmoji('');
                    setShowIconPicker(false);
                  }}
                  onClose={() => setShowIconPicker(false)}
                />
              </div>
            )}
          </div>

          <div className="project-config__field">
            <label className="project-config__label">Emoji</label>
            <div className="project-config__icon-row">
              <button
                className="project-config__icon-btn"
                onClick={() => {
                  setShowEmojiPicker(!showEmojiPicker);
                  setShowIconPicker(false);
                }}
              >
                <span>{emoji || 'None'}</span>
              </button>
              {emoji && (
                <button
                  className="project-config__icon-btn"
                  onClick={() => setEmoji('')}
                  title="Clear emoji"
                >
                  <span className="codicon codicon-discard" />
                </button>
              )}
            </div>
            {showEmojiPicker && (
              <div style={{ position: 'relative', zIndex: 20 }}>
                <EmojiPicker
                  currentEmoji={emoji || null}
                  onSelect={(e) => {
                    setEmoji(e ?? '');
                    if (e) setCustomIcon(null);
                    setShowEmojiPicker(false);
                  }}
                  onClose={() => setShowEmojiPicker(false)}
                />
              </div>
            )}
          </div>
        </div>

        <div className="project-config__field">
          <label className="project-config__label">Tags</label>
          <div className="project-config__tag-list">
            {tags.map((tag, index) => (
              <TagChip
                key={tag.name}
                tag={tag}
                index={index}
                selected={selectedTags.includes(tag.name)}
                onClick={() => toggleTag(tag.name)}
              />
            ))}
            {tags.length === 0 && (
              <span className="project-config__hint">
                Create tags in the Tags view to assign them here.
              </span>
            )}
          </div>
        </div>

        <div className="project-config__field">
          <label htmlFor="group" className="project-config__label">
            Group
          </label>
          <GroupInput
            className="panel-input"
            placeholder="e.g. Work/Frontend"
            value={group}
            onChange={setGroup}
            existingGroups={existingGroups}
            onSubmit={handleSave}
          />
          <span className="project-config__hint">Use / to create nested groups</span>
        </div>
      </div>

      {/* Location section */}
      <div className="project-config__section">
        <div className="project-config__section-title">Location</div>
        <div className="project-config__field">
          <label htmlFor="rootPath" className="project-config__label">
            Path
          </label>
          <input
            className="panel-input"
            type="text"
            id="rootPath"
            value={rootPath}
            onChange={(e) => setRootPath(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && rootPath.trim()) handleSave();
            }}
          />
        </div>
        {error && (
          <div className="field-error" role="alert">
            {error}
          </div>
        )}
        {project.remoteHost && (
          <div className="project-config__field">
            <label htmlFor="remoteHost" className="project-config__label">
              Remote Host
            </label>
            <input
              className="panel-input"
              type="text"
              id="remoteHost"
              value={remoteHost}
              onChange={(e) => setRemoteHost(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            />
            <span className="project-config__hint">
              Clear this field to use the path as a local folder.
            </span>
          </div>
        )}
      </div>

      {!remoteHost.trim() && (
        <div className="project-config__section">
          <div className="project-config__section-title">Launch</div>

          <div className="project-config__field">
            <label htmlFor="terminalProfile" className="project-config__label">
              Terminal Profile
            </label>
            <input
              className="panel-input"
              type="text"
              placeholder="Default shell"
              id="terminalProfile"
              value={terminalProfile}
              onChange={(e) => setTerminalProfile(e.target.value)}
            />
            <span className="project-config__hint">
              Shell path for "Open in Terminal" (e.g. /bin/zsh)
            </span>
          </div>

          <div className="project-config__field">
            <label className="project-config__label">Environment Variables</label>
            <EnvVarEditor envVars={envVars} onChange={setEnvVars} pendingRef={envVarPendingRef} />
          </div>
        </div>
      )}
    </ProjectPanel>
  );
}
