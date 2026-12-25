import type { Tag } from '../../types.js';
import { Toggle } from '@/components/ui/toggle';
import { getDefaultColors, useTheme } from '../utils/themeUtils.js';

interface TagChipProps {
  tag: Tag;
  index: number;
  selected: boolean;
  onClick: () => void;
}

export function TagChip({ tag, index, selected, onClick }: TagChipProps) {
  const colors = getDefaultColors(useTheme());
  const color = tag.color ?? colors[index % colors.length];
  return (
    <Toggle
      variant="outline"
      size="xs"
      className="filter-chip [--icon-size:13px]"
      pressed={selected}
      onPressedChange={onClick}
    >
      {selected ? (
        <span aria-hidden="true" className="codicon codicon-check" />
      ) : (
        <span className="chip-dot" style={{ backgroundColor: color }} />
      )}
      {tag.name}
    </Toggle>
  );
}
