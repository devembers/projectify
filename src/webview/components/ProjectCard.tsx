import { useEffect, useRef, useState } from 'react';
import type { Project, Tag } from '../../types.js';
import { displayPath } from '../../shared/location.js';
import { postMessage } from '../vscodeApi.js';
import { TagBadgeByName } from './TagBadge.js';
import { IconButton } from './IconButton.js';
import { EditDialog } from './EditDialog.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import { IconPicker } from './IconPicker.js';

interface ProjectCardProps {
  project: Project;
  showGroup: boolean;
  tags: Tag[];
  isCurrent: boolean;
  isActive: boolean;
  onConfigure: (projectId: string) => void;
  remoteAliases: string[];
}

export function ProjectCard({
  project,
  showGroup,
  tags,
  isCurrent,
  isActive,
  onConfigure,
  remoteAliases,
}: ProjectCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);

  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(openTimer.current), []);

  const handleOpen = (e: React.MouseEvent) => {
    const open = () =>
      postMessage({ type: 'action:openProject', projectId: project.id, newWindow: e.altKey });
    // A double-click on the name starts a rename. Keyboard opens stay immediate.
    if (e.detail && (e.target as HTMLElement).closest('.project-card__name') && !e.altKey) {
      clearTimeout(openTimer.current);
      if (e.detail === 1) openTimer.current = setTimeout(open, 250);
    } else open();
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setEditing(true);
  };

  const handleEditConfirm = (newName: string) => {
    if (newName !== project.name) {
      postMessage({ type: 'action:editProject', projectId: project.id, newName });
    }
    setEditing(false);
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    postMessage({ type: 'action:toggleFavorite', projectId: project.id });
  };

  const handleIconSelect = (icon: string | null) => {
    postMessage({ type: 'action:setProjectIcon', projectId: project.id, icon });
    setShowIconPicker(false);
  };

  const cardClass = [
    'project-card',
    isCurrent && 'project-card--current',
    !project.isAvailable && 'project-card--unavailable',
  ]
    .filter(Boolean)
    .join(' ');

  const iconName = !project.isAvailable ? 'warning' : (project.customIcon ?? 'code');

  const showEmoji = project.isAvailable && project.emoji;

  return (
    <div>
      <div className={cardClass} onClick={handleOpen}>
        <div className="project-card__top-row">
          <button
            aria-label={`Change icon for ${project.name}`}
            className="project-card__icon project-card__icon--clickable"
            onClick={(e) => {
              e.stopPropagation();
              setShowIconPicker(!showIconPicker);
            }}
            title="Change icon"
          >
            {showEmoji ? (
              <span className="project-card__emoji">{project.emoji}</span>
            ) : (
              <span className={`codicon codicon-${iconName}`} />
            )}
          </button>

          {(isCurrent || isActive) && (
            <span
              className={`project-card__status-dot ${isCurrent ? 'project-card__status-dot--current' : 'project-card__status-dot--active'}`}
              title={isCurrent ? 'Current project' : 'Open in another window'}
            />
          )}

          {editing ? (
            <div className="project-card__name--editing" onClick={(e) => e.stopPropagation()}>
              <EditDialog
                initialValue={project.name}
                onConfirm={handleEditConfirm}
                onCancel={() => setEditing(false)}
              />
            </div>
          ) : (
            <button
              className="project-card__name"
              data-navigate
              aria-current={isCurrent || undefined}
              onKeyDown={(e) => {
                if (e.key === 'F2') {
                  e.preventDefault();
                  setEditing(true);
                }
              }}
              onDoubleClick={handleDoubleClick}
              title={`${displayPath(project)}\nAlt+click to open in a new window · F2 to rename`}
            >
              {project.name}
            </button>
          )}
          <div className="project-card__actions">
            <IconButton
              className="on-hover"
              icon="settings-gear"
              title="Configure"
              onClick={() => onConfigure(project.id)}
            />
            <IconButton
              className={project.isFavorite ? 'starred' : 'on-hover'}
              icon={project.isFavorite ? 'star-full' : 'star-empty'}
              title={project.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              onClick={handleToggleFavorite}
            />
            <button
              className="icon-button"
              aria-expanded={expanded}
              title="More actions"
              aria-label={`More actions for ${project.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
                setConfirmingRemove(false);
              }}
            >
              <span className="codicon codicon-ellipsis" />
            </button>
          </div>
        </div>
        {(project.remoteHost || (showGroup && project.group)) && (
          <div className="project-card__meta">
            {showGroup && project.group && <span>{project.group}</span>}
            {project.remoteHost && (
              <span className="project-card__remote">
                <span className="codicon codicon-remote" />
                {project.remoteHost}
                {remoteAliases.length > 0 && ` (${remoteAliases.join(', ')})`}
              </span>
            )}
          </div>
        )}
        {project.tags.length > 0 && (
          <div className="project-card__tags">
            {project.tags.map((tagName) => (
              <TagBadgeByName key={tagName} name={tagName} allTags={tags} />
            ))}
          </div>
        )}
      </div>
      {expanded && (
        <div className="project-tools">
          <code>{displayPath(project)}</code>
          {!project.isAvailable && (
            <div className="field-error">Folder unavailable. Check the path in Configure.</div>
          )}
          <div className="project-tools__row">
            <IconButton
              icon="link-external"
              title="Open in New Window"
              onClick={() =>
                postMessage({ type: 'action:openProject', projectId: project.id, newWindow: true })
              }
            />
            <IconButton
              icon="copy"
              title="Copy Path"
              onClick={() => postMessage({ type: 'action:copyPath', projectId: project.id })}
            />
            {!project.remoteHost && (
              <IconButton
                icon="terminal"
                title="Open in Terminal"
                onClick={() => postMessage({ type: 'action:openInTerminal', projectId: project.id })}
              />
            )}
            {!project.remoteHost && (
              <IconButton
                icon="folder-opened"
                title="Reveal in File Manager"
                onClick={() => postMessage({ type: 'action:revealInExplorer', projectId: project.id })}
              />
            )}
            <IconButton icon="edit" title="Rename" onClick={() => setEditing(true)} />
            <IconButton icon="trash" title="Remove" danger onClick={() => setConfirmingRemove(true)} />
          </div>
        </div>
      )}

      {showIconPicker && (
        <div style={{ position: 'relative', zIndex: 20 }}>
          <IconPicker
            currentIcon={project.customIcon ?? null}
            onSelect={handleIconSelect}
            onClose={() => setShowIconPicker(false)}
          />
        </div>
      )}

      {confirmingRemove && (
        <ConfirmDialog
          message={`Remove "${project.name}"?`}
          confirmLabel="Remove"
          onConfirm={() => {
            postMessage({ type: 'action:removeProject', projectId: project.id });
            setConfirmingRemove(false);
          }}
          onCancel={() => setConfirmingRemove(false)}
        />
      )}
    </div>
  );
}
