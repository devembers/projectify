import { useState } from 'react';
import type { Project } from '../../types.js';
import { ProjectList, type ListProps } from './ProjectList.js';
import { TagManager } from './TagManager.js';
import { getDefaultColors, isLightColor, useTheme } from '../utils/themeUtils.js';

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
  const colors = getDefaultColors(useTheme());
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
          {tags.map((tag, index) => {
            const color = tag.color ?? colors[index % colors.length];
            const active = selectedTags.includes(tag.name);
            return (
              <button
                key={tag.name}
                className={`filter-chip ${active ? 'filter-chip--active' : ''}`}
                aria-pressed={active}
                onClick={() => toggleTag(tag.name)}
                style={
                  active
                    ? { backgroundColor: color, color: isLightColor(color) ? '#1e1e1e' : '#ffffff' }
                    : undefined
                }
              >
                {active ? (
                  <span className="codicon codicon-check" />
                ) : (
                  <span className="chip-dot" style={{ backgroundColor: color }} />
                )}
                {tag.name}
              </button>
            );
          })}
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
      {(managing || !tags.length) && <TagManager tags={tags} projects={allProjects} />}
      {allProjects.length > 0 && <ProjectList {...listProps} flat />}
    </div>
  );
}
