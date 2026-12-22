import { useState } from 'react';
import type { Project } from '../../types.js';
import { ProjectList, type ListProps } from './ProjectList.js';
import { TagManager } from './TagManager.js';
import { TagChip } from './TagChip.js';

interface TagFilterViewProps extends ListProps {
  allProjects: Project[];
  selectedTags: string[];
  onSelectedTagsChange: (tags: string[]) => void;
}

export function TagFilterView({
  allProjects,
  selectedTags,
  onSelectedTagsChange,
  ...listProps
}: TagFilterViewProps) {
  const { tags } = listProps;
  const [managing, setManaging] = useState(false);
  const toggleTag = (tagName: string) => {
    if (selectedTags.includes(tagName)) {
      onSelectedTagsChange(selectedTags.filter((t) => t !== tagName));
    } else {
      onSelectedTagsChange([...selectedTags, tagName]);
    }
  };

  return (
    <div className="tag-filter-view">
      {tags.length > 0 && (
        <div className="filter-chips">
          {tags.map((tag, index) => (
            <TagChip
              key={tag.name}
              tag={tag}
              index={index}
              selected={selectedTags.includes(tag.name)}
              onClick={() => toggleTag(tag.name)}
            />
          ))}
          {selectedTags.length > 0 && (
            <button className="filter-chip filter-chip--clear" onClick={() => onSelectedTagsChange([])}>
              <span className="codicon codicon-close" /> Clear
            </button>
          )}
        </div>
      )}

      {tags.length > 0 && (
        <button
          className="tag-filter-view__management-toggle"
          aria-expanded={managing}
          onClick={() => setManaging(!managing)}
        >
          <span className={`codicon codicon-chevron-${managing ? 'down' : 'right'}`} /> Manage tags
        </button>
      )}
      {(managing || !tags.length) && (
        <TagManager
          tags={tags}
          projects={allProjects}
          onRename={(oldName, newName) =>
            onSelectedTagsChange(selectedTags.map((t) => (t === oldName ? newName : t)))
          }
        />
      )}
      {allProjects.length > 0 && <ProjectList {...listProps} flat />}
    </div>
  );
}
