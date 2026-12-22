interface ConfirmDialogProps {
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div
      className="confirm-dialog"
      role="group"
      aria-label={message}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <span className="confirm-dialog__text">{message}</span>
      <button autoFocus className="confirm-dialog__btn confirm-dialog__btn--cancel" onClick={onCancel}>
        Cancel
      </button>
      <button className="confirm-dialog__btn confirm-dialog__btn--confirm" onClick={onConfirm}>
        {confirmLabel}
      </button>
    </div>
  );
}
