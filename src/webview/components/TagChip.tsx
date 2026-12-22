import type { Tag } from '../../types.js';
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
    <button
      className={`filter-chip ${selected ? 'filter-chip--active' : ''}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {selected ? (
        <span className="codicon codicon-check" />
      ) : (
        <span className="chip-dot" style={{ backgroundColor: color }} />
      )}
      {tag.name}
    </button>
  );
}
