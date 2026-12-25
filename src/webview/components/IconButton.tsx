import type { ComponentProps } from 'react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Hint } from './Hint.js';

interface IconButtonProps extends Omit<ComponentProps<typeof Button>, 'title' | 'children'> {
  icon: string;
  title: string;
  danger?: boolean;
}

/** Renders a codicon icon button. Pass the codicon name without the `codicon-` prefix. */
export function IconButton({ icon, title, danger, className, onClick, ...props }: IconButtonProps) {
  return (
    <Hint text={title}>
      <Button
        variant={danger ? 'destructive' : 'ghost'}
        size="icon"
        // Keep the hint reachable while the action is unavailable.
        focusableWhenDisabled
        aria-label={title}
        className={cn('icon-button', danger && 'icon-button--danger', className)}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.(e);
        }}
        {...props}
      >
        <span aria-hidden="true" className={`codicon codicon-${icon}`} />
      </Button>
    </Hint>
  );
}
