import { useEffect, type ReactElement, type ReactNode } from 'react';
import {
  createTooltipHandle,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Every hint shares one popup. The pickers alone have hundreds of triggers.
const hints = createTooltipHandle<string>();

export function HintProvider({ children }: { children: ReactNode }) {
  // Typing or arrowing through a list leaves a hint from the resting pointer over the rows.
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (!['Alt', 'Control', 'Meta', 'Shift'].includes(e.key)) hints.close();
    };
    document.addEventListener('keydown', close, true);
    return () => document.removeEventListener('keydown', close, true);
  }, []);

  return (
    <TooltipProvider>
      {children}
      <Tooltip
        handle={hints}
        disableHoverablePopup
        onOpenChange={(open, details) => {
          if (
            open &&
            details.reason === 'trigger-focus' &&
            details.trigger?.hasAttribute('data-hint-hover')
          )
            details.cancel();
        }}
      >
        {({ payload }) => <TooltipContent>{payload}</TooltipContent>}
      </Tooltip>
    </TooltipProvider>
  );
}

interface HintProps {
  text: string;
  /**
   * Ignore keyboard focus. Use it for list rows and fields, where a popup on each
   * arrow key or `/` press would cover the rows around it.
   */
  hoverOnly?: boolean;
  /** One element that forwards its props, usually a Button. */
  children: ReactElement<Record<string, unknown>>;
}

/** Explains a control on hover and focus. Icon-only controls still need their own aria-label. */
export function Hint({ text, hoverOnly, children }: HintProps) {
  return (
    <TooltipTrigger
      handle={hints}
      payload={text}
      data-hint-hover={hoverOnly || undefined}
      aria-description={children.props['aria-label'] ? undefined : text}
      render={children}
    />
  );
}
