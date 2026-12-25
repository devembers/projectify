import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from 'cn';

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn('flex flex-col', className)} {...props} />;
}

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn('flex min-w-0 items-center gap-(--space-xs)', className)}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex min-h-(--header-height) cursor-pointer items-center justify-center gap-(--space-sm) rounded-sm px-(--space-md) text-sm whitespace-nowrap text-muted-foreground select-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring',
        'hover:bg-(--vscode-modernTab-hoverBackground,var(--bg-hover)) hover:text-(--vscode-modernTab-hoverForeground,var(--fg-primary))',
        'data-active:bg-(--vscode-modernTab-activeBackground,var(--bg-selected)) data-active:font-semibold data-active:text-(--vscode-modernTab-activeForeground,var(--fg-selected))',
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel data-slot="tabs-content" className={cn('outline-none', className)} {...props} />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
