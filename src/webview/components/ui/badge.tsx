import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

const badgeVariants = cva(
  'inline-flex min-h-4 w-fit items-center justify-center rounded-sm border border-transparent px-(--space-sm) text-[length:var(--small-size)] leading-[15px] wrap-anywhere',
  {
    variants: {
      variant: {
        default: 'bg-(--bg-badge) text-(--fg-badge)',
        /** Colors come from the caller, for example a tag's own color. */
        tag: '',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function Badge({
  className,
  variant = 'default',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>({ className: cn(badgeVariants({ variant }), className) }, props),
    render,
    state: {
      slot: 'badge',
      variant,
    },
  });
}

export { Badge, badgeVariants };
