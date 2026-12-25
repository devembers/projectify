import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Project, Tag } from '../../types.js';
import { postMessage } from '../vscodeApi.js';
import { IconButton } from './IconButton.js';
import { EditDialog } from './EditDialog.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import { Hint } from './Hint.js';
import { useTheme, getDefaultColors, getTagPalette } from '../utils/themeUtils.js';

interface TagManagerProps {
  tags: Tag[];
  onRename: (oldName: string, newName: string) => void;
  projects: Project[];
}

export function TagManager({ tags, projects, onRename }: TagManagerProps) {
  const themeKind = useTheme();
  const defaults = getDefaultColors(themeKind);
  const tagColors = getTagPalette(themeKind);
  const [newTagName, setNewTagName] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [colorPickerTag, setColorPickerTag] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const tagCounts = new Map<string, number>();
  for (const p of projects) {
    for (const t of p.tags) {
      tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
    }
  }

  const duplicate = tags.some((tag) => tag.name === newTagName.trim());
  const handleCreateTag = () => {
    const name = newTagName.trim();
    if (!name || duplicate) return;
    setColorPickerTag(null);
    postMessage({ type: 'action:createTag', name });
    setNewTagName('');
    inputRef.current?.focus();
  };

  const handleRename = (oldName: string, newName: string) => {
    if (newName !== oldName && !tags.some((t) => t.name === newName)) {
      postMessage({ type: 'action:renameTag', oldName, newName });
      onRename(oldName, newName);
    }
    setEditingTag(null);
  };

  const handleDelete = (name: string) => {
    postMessage({ type: 'action:deleteTag', name });
    setConfirmDelete(null);
  };

  const tagColor = (tag: Tag, index: number) => tag.color ?? defaults[index % defaults.length];

  // Choosing the current color again clears the group, so there is nothing to save.
  const handleColorChange = (tagName: string, color: string | undefined) => {
    if (color) postMessage({ type: 'action:updateTagColor', name: tagName, color });
    setColorPickerTag(null);
  };

  return (
    <div className="tag-manager">
      <div className="tag-manager__create">
        <Input
          ref={inputRef}
          className="flex-1 px-(--space-md)"
          aria-label="New tag name"
          aria-invalid={duplicate}
          placeholder="New tag name"
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleCreateTag();
          }}
        />
        <IconButton
          icon="add"
          title="Create tag"
          onClick={handleCreateTag}
          disabled={!newTagName.trim() || duplicate}
        />
      </div>

      {duplicate && (
        <span className="field-error" role="alert">
          This tag already exists.
        </span>
      )}
      {tags.length === 0 ? (
        <div className="tag-manager__empty">
          No tags yet. Create one above to organize your projects.
        </div>
      ) : (
        <div className="tag-manager__list">
          {tags.map((tag, index) => (
            <div key={tag.name}>
              <div className="tag-manager__item">
                <Popover
                  open={colorPickerTag === tag.name}
                  onOpenChange={(open) => setColorPickerTag(open ? tag.name : null)}
                >
                  <Hint text="Change color">
                    <PopoverTrigger
                      render={<Button variant="outline" size="none" />}
                      aria-label={`Change color of ${tag.name}`}
                      className="size-4 rounded-full"
                      style={{ backgroundColor: tagColor(tag, index) }}
                    />
                  </Hint>
                  <PopoverContent className="w-[188px]" aria-label={`Choose color for ${tag.name}`}>
                    <ToggleGroup
                      variant="cell"
                      size="none"
                      aria-label={`Colors for ${tag.name}`}
                      value={[tagColor(tag, index)]}
                      onValueChange={([color]) => handleColorChange(tag.name, color)}
                    >
                      {tagColors.map((color) => (
                        <Hint key={color} text={color}>
                          <ToggleGroupItem
                            value={color}
                            aria-label={color}
                            className="size-[18px] rounded-full border-2 border-transparent hover:border-foreground aria-pressed:border-foreground"
                            style={{ backgroundColor: color }}
                          />
                        </Hint>
                      ))}
                    </ToggleGroup>
                  </PopoverContent>
                </Popover>

                {editingTag === tag.name ? (
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <EditDialog
                      initialValue={tag.name}
                      onConfirm={(newName) => handleRename(tag.name, newName)}
                      onCancel={() => setEditingTag(null)}
                    />
                  </div>
                ) : (
                  <>
                    <span className="tag-manager__name">{tag.name}</span>
                    <span className="tag-manager__count">{tagCounts.get(tag.name) ?? 0}</span>
                  </>
                )}

                <div className="tag-manager__actions">
                  <IconButton icon="edit" title="Rename" onClick={() => setEditingTag(tag.name)} />
                  <IconButton
                    icon="trash"
                    title="Delete"
                    danger
                    onClick={() => setConfirmDelete(tag.name)}
                  />
                </div>
              </div>

              <ConfirmDialog
                open={confirmDelete === tag.name}
                title={`Delete tag "${tag.name}"?`}
                description="It will be removed from all projects."
                confirmLabel="Delete"
                onConfirm={() => handleDelete(tag.name)}
                onCancel={() => setConfirmDelete(null)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
