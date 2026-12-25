import { useEffect, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { IconButton } from './IconButton.js';
import { TagBadgeByName } from './TagBadge.js';
import type { Project, Tag } from '../../types.js';
import { locationKey, validHost } from '../../shared/location.js';

interface PanelProps {
  title: string;
  submit: string;
  disabled: boolean;
  children: ReactNode;
  onClose: () => void;
  onSubmit: () => void;
}

export function ProjectPanel({ title, submit, disabled, children, onClose, onSubmit }: PanelProps) {
  // Pickers and suggestions consume the first Escape. Their focused input may
  // unmount, leaving the next key event targeted at the document body.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <section className="project-panel" aria-label={title}>
      <header className="project-panel__header">
        <h2>{title}</h2>
        <IconButton icon="close" title="Close" onClick={onClose} />
      </header>
      <div className="project-panel__body">{children}</div>
      <footer className="project-panel__footer">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={disabled} onClick={onSubmit}>
          {submit}
        </Button>
      </footer>
    </section>
  );
}

export function ProjectPreview({
  name,
  group,
  icon,
  emoji,
  selectedTags = [],
  tags = [],
}: {
  name: string;
  group: string;
  icon?: string | null;
  emoji?: string;
  selectedTags?: string[];
  tags?: Tag[];
}) {
  return (
    <section className="project-preview" aria-label="Project preview">
      <span className="project-preview__icon">
        {emoji || <span aria-hidden="true" className={`codicon codicon-${icon ?? 'code'}`} />}
      </span>
      <div>
        <strong>{name.trim() || 'Untitled project'}</strong>
        {group && <div className="project-preview__group">{group}</div>}
        {selectedTags.length > 0 && (
          <div className="project-preview__tags">
            {selectedTags.map((tag) => (
              <TagBadgeByName key={tag} name={tag} allTags={tags} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function locationError(
  projects: Project[],
  rootPath: string,
  remoteHost?: string,
  id?: string,
): string {
  if (remoteHost && !validHost(remoteHost))
    return 'Enter a host or SSH alias without spaces or slashes.';
  if (!rootPath) return '';
  if (remoteHost && !rootPath.startsWith('/')) return 'Start the remote path with /';
  if (!remoteHost && !/^(?:[a-z]:[\\/]|[\\/]|~(?:[\\/]|$))/i.test(rootPath))
    return 'Enter a full folder path.';
  const key = locationKey({ rootPath, remoteHost });
  const duplicate = projects.find((p) => p.id !== id && locationKey(p) === key);
  return duplicate ? `Already saved as “${duplicate.name}”.` : '';
}
