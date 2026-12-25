import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import type { Project, Tag } from '../../types.js';
import { displayPath } from '../../shared/location.js';
import { postMessage } from '../vscodeApi.js';
import { TagBadgeByName } from './TagBadge.js';
import { IconButton } from './IconButton.js';
import { EditDialog } from './EditDialog.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import { Hint } from './Hint.js';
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

  const handleToggleFavorite = () => {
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

  const status = isCurrent ? 'Current project' : isActive ? 'Open in another window' : '';
  const showEmoji = project.isAvailable && project.emoji;

  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <Popover open={showIconPicker} onOpenChange={setShowIconPicker}>
        <div className={cardClass} onClick={handleOpen}>
          <div className="project-card__top-row">
            <Hint text="Change icon">
              <PopoverTrigger
                render={<Button variant="row" size="none" />}
                aria-label={`Change icon for ${project.name}`}
                className="project-card__icon h-(--action-size) w-(--icon-size) justify-center text-[length:var(--icon-size)] hover:bg-accent"
                onClick={(e) => e.stopPropagation()}
              >
                {showEmoji ? (
                  <span>{project.emoji}</span>
                ) : (
                  <span aria-hidden="true" className={`codicon codicon-${iconName}`} />
                )}
              </PopoverTrigger>
            </Hint>

            {editing ? (
              <div className="project-card__name--editing" onClick={(e) => e.stopPropagation()}>
                <EditDialog
                  initialValue={project.name}
                  onConfirm={handleEditConfirm}
                  onCancel={() => setEditing(false)}
                />
              </div>
            ) : (
              <Hint
                hoverOnly
                text={[status, displayPath(project), 'Alt+click to open in a new window · F2 to rename']
                  .filter(Boolean)
                  .join('\n')}
              >
                <Button
                  variant="row"
                  size="none"
                  className="project-card__name min-w-0 flex-1 text-base focus-visible:outline-none"
                  data-navigate
                  aria-current={isCurrent || undefined}
                  onKeyDown={(e) => {
                    if (e.key === 'F2') {
                      e.preventDefault();
                      setEditing(true);
                    }
                  }}
                  onDoubleClick={handleDoubleClick}
                >
                  <span className="project-card__label">{project.name}</span>
                  {status && (
                    <span
                      role="img"
                      aria-label={status}
                      className={`project-card__status-dot ${isCurrent ? 'project-card__status-dot--current' : 'project-card__status-dot--active'}`}
                    />
                  )}
                </Button>
              </Hint>
            )}
            <div className="project-card__actions">
              <IconButton
                icon="settings-gear"
                title="Configure"
                onClick={() => onConfigure(project.id)}
              />
              <IconButton
                className={
                  project.isFavorite
                    ? 'starred text-starred not-data-disabled:hover:text-starred'
                    : undefined
                }
                icon={project.isFavorite ? 'star-full' : 'star-empty'}
                title={project.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                onClick={handleToggleFavorite}
              />
              <CollapsibleTrigger
                render={
                  <IconButton
                    icon="ellipsis"
                    title="More actions"
                    aria-label={`More actions for ${project.name}`}
                  />
                }
              />
            </div>
          </div>
          {(project.remoteHost || (showGroup && project.group)) && (
            <div className="project-card__meta">
              {showGroup && project.group && <span>{project.group}</span>}
              {project.remoteHost && (
                <span className="project-card__remote">
                  <span aria-hidden="true" className="codicon codicon-remote" />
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
        <CollapsibleContent className="project-tools">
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
        </CollapsibleContent>

        <IconPicker currentIcon={project.customIcon ?? null} onSelect={handleIconSelect} />

        <ConfirmDialog
          open={confirmingRemove}
          title={`Remove "${project.name}"?`}
          confirmLabel="Remove"
          onConfirm={() => {
            postMessage({ type: 'action:removeProject', projectId: project.id });
            setConfirmingRemove(false);
          }}
          onCancel={() => setConfirmingRemove(false)}
        />
      </Popover>
    </Collapsible>
  );
}
