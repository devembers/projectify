interface EmptyStateProps {
  onAddProject: () => void;
}

export function EmptyState({ onAddProject }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon empty-state__logo" aria-hidden="true" />
      <h2 className="empty-state__title">No projects yet</h2>
      <p className="empty-state__desc">Add a local folder or an SSH project to get started.</p>
      <button className="panel-btn panel-btn--primary" onClick={onAddProject}>
        <span className="codicon codicon-add" /> Add Project
      </button>
    </div>
  );
}
