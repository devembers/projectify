import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-(--space-sm) rounded-sm border border-transparent font-medium whitespace-nowrap select-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring data-disabled:cursor-default data-disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'border-(--border-button) bg-primary text-primary-foreground not-data-disabled:hover:bg-(--bg-button-hover)',
        secondary:
          'border-(--border-secondary) bg-secondary text-secondary-foreground not-data-disabled:hover:bg-(--bg-button-secondary-hover)',
        outline: 'rounded-md border-border bg-card font-normal hover:bg-accent',
        ghost:
          'border-0 font-normal text-muted-foreground transition-colors duration-100 not-data-disabled:hover:bg-toolbar-hover not-data-disabled:hover:text-foreground',
        destructive:
          'border-0 font-normal text-muted-foreground transition-colors duration-100 not-data-disabled:hover:bg-toolbar-hover not-data-disabled:hover:text-destructive',
        link: 'border-0 font-normal text-link hover:underline',
        /** A full-width row whose container paints the hover and selection colors. */
        row: 'justify-start border-0 text-left font-normal whitespace-normal',
      },
      size: {
        default: 'px-(--space-lg) py-(--input-padding) text-base',
        sm: 'px-(--space-md) py-(--space-xs) text-sm',
        icon: 'h-(--action-size) w-(--action-width,var(--action-size)) p-0',
        none: 'p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
