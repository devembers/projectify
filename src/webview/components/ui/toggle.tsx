import { Toggle as TogglePrimitive } from '@base-ui/react/toggle';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

const toggleVariants = cva(
  'inline-flex cursor-pointer items-center rounded-sm select-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring data-disabled:cursor-default data-disabled:opacity-50',
  {
    variants: {
      variant: {
        /** Matches the option buttons inside VS Code's own search fields. */
        default:
          'gap-(--space-xs) text-muted-foreground hover:bg-accent aria-pressed:bg-(--vscode-inputOption-activeBackground,var(--bg-selected)) aria-pressed:text-(--vscode-inputOption-activeForeground,var(--fg-selected)) aria-pressed:inset-ring aria-pressed:inset-ring-(--vscode-inputOption-activeBorder,transparent)',
        outline:
          'max-w-full gap-[5px] border border-input text-left wrap-anywhere text-foreground hover:bg-accent aria-pressed:border-border aria-pressed:bg-selected aria-pressed:text-selected-foreground',
        row: 'w-full flex-wrap gap-x-(--space-sm) gap-y-[3px] rounded-md text-left wrap-anywhere hover:bg-accent aria-pressed:bg-selected aria-pressed:text-selected-foreground',
        /** A color or icon in a picker grid. */
        cell: 'justify-center text-muted-foreground hover:bg-accent hover:text-foreground aria-pressed:bg-(--bg-active) aria-pressed:text-(--fg-active)',
      },
      size: {
        default: 'px-(--space-sm) py-(--space-xxs) text-sm max-[270px]:px-(--space-xs)',
        xs: 'min-h-[calc(20px+var(--row-gap)*2)] px-(--space-md) py-(--space-xxs) text-xs',
        lg: 'p-(--space-sm) text-sm',
        icon: 'size-7 p-0',
        'icon-lg': 'size-8 p-0 text-[18px]',
        none: 'p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Toggle({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
