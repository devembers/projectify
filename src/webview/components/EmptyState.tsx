import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  onAddProject: () => void;
}

export function EmptyState({ onAddProject }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon empty-state__logo" aria-hidden="true" />
      <h2 className="empty-state__title">No projects yet</h2>
      <p className="empty-state__desc">Add a local folder or an SSH project to get started.</p>
      <Button onClick={onAddProject}>
        <span aria-hidden="true" className="codicon codicon-add" /> Add Project
      </Button>
    </div>
  );
}
