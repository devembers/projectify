import * as React from 'react';
import { cn } from 'cn';

function Kbd({ className, ...props }: React.ComponentProps<'kbd'>) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        'pointer-events-none inline-flex w-fit items-center justify-center rounded-sm border border-border px-(--space-xs) text-xs text-muted-foreground select-none',
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
