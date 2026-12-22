interface IconButtonProps {
  icon: string;
  title: string;
  onClick: (e: React.MouseEvent) => void;
  danger?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Renders a codicon icon button. Pass the codicon name without the `codicon-` prefix. */
export function IconButton({ icon, title, onClick, danger, disabled, className }: IconButtonProps) {
  return (
    <button
      className={`icon-button ${danger ? 'icon-button--danger' : ''} ${className ?? ''}`}
      type="button"
      disabled={disabled}
      title={title}
      aria-label={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
    >
      <span aria-hidden="true" className={`codicon codicon-${icon}`} />
    </button>
  );
}
