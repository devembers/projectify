import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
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

  const manager = (
    <TagManager
      tags={tags}
      projects={allProjects}
      onRename={(oldName, newName) =>
        onSelectedTagsChange(selectedTags.map((t) => (t === oldName ? newName : t)))
      }
    />
  );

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
            <Button
              variant="ghost"
              size="sm"
              className="min-h-[calc(20px+var(--row-gap)*2)] gap-[5px] py-0 text-xs [--icon-size:13px]"
              onClick={() => onSelectedTagsChange([])}
            >
              <span aria-hidden="true" className="codicon codicon-close" /> Clear
            </Button>
          )}
        </div>
      )}

      {tags.length > 0 ? (
        <Collapsible open={managing} onOpenChange={setManaging}>
          <CollapsibleTrigger
            render={<Button variant="row" size="none" />}
            className="section-header w-full gap-(--space-xs) rounded-none px-(--gutter) font-semibold hover:bg-accent"
          >
            <span
              aria-hidden="true"
              className={`codicon codicon-chevron-${managing ? 'down' : 'right'}`}
            />{' '}
            Manage tags
          </CollapsibleTrigger>
          <CollapsibleContent>{manager}</CollapsibleContent>
        </Collapsible>
      ) : (
        manager
      )}
      {allProjects.length > 0 && <ProjectList {...listProps} flat />}
    </div>
  );
}
