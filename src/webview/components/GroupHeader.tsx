import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CollapsibleTrigger } from '@/components/ui/collapsible';
import { EditDialog } from './EditDialog.js';
import { Hint } from './Hint.js';

interface GroupHeaderProps {
  label: string;
  count: number;
  collapsed: boolean;
  onToggle: (recursive: boolean) => void;
  onRename?: (newName: string) => void;
}

/** The trigger of a Collapsible, which owns the open state and passes on clicks. */
export function GroupHeader({ label, count, collapsed, onToggle, onRename }: GroupHeaderProps) {
  const [editing, setEditing] = useState(false);

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!onRename) return;
    e.stopPropagation();
    setEditing(true);
  };

  const handleRenameConfirm = (newName: string) => {
    setEditing(false);
    if (newName !== label && onRename) {
      onRename(newName);
    }
  };

  const chevron = (
    <span className={`group-header__chevron ${collapsed ? 'group-header__chevron--collapsed' : ''}`}>
      <span aria-hidden="true" className="codicon codicon-chevron-down" />
    </span>
  );

  if (editing) {
    return (
      <div className="group-header section-header rounded-sm px-(--space-xs)">
        {chevron}
        <span className="group-header__name--editing">
          <EditDialog
            initialValue={label}
            onConfirm={handleRenameConfirm}
            onCancel={() => setEditing(false)}
          />
        </span>
      </div>
    );
  }

  return (
    <Hint hoverOnly text={onRename ? 'Alt+click to toggle nested groups · F2 to rename' : label}>
      <CollapsibleTrigger
        render={<Button variant="row" size="none" />}
        className="group-header section-header w-full gap-(--space-xs) px-(--space-xs) font-semibold"
        data-navigate
        onKeyDown={(e) => {
          if (e.key === 'F2' && onRename) setEditing(true);
          else if (
            e.key === 'Enter' ||
            e.key === ' ' ||
            (collapsed && e.key === 'ArrowRight') ||
            (!collapsed && e.key === 'ArrowLeft')
          )
            onToggle(e.altKey);
          else return;
          e.preventDefault();
        }}
      >
        {chevron}
        <span className="group-header__label" onDoubleClick={handleDoubleClick}>
          {label}
        </span>
        <span className="group-header__count">{count}</span>
      </CollapsibleTrigger>
    </Hint>
  );
}
