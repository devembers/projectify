import * as React from 'react';
import { Autocomplete as AutocompletePrimitive } from '@base-ui/react/autocomplete';
import { cn } from 'cn';

import { Input } from '@/components/ui/input';

/** shadcn's Combobox, on the Base UI part that accepts free text as well as a suggestion. */
const Autocomplete = AutocompletePrimitive.Root;

function AutocompleteInput({ ...props }: AutocompletePrimitive.Input.Props) {
  return <AutocompletePrimitive.Input render={<Input />} {...props} />;
}

function AutocompleteContent({
  className,
  sideOffset = 2,
  ...props
}: AutocompletePrimitive.Popup.Props & Pick<AutocompletePrimitive.Positioner.Props, 'sideOffset'>) {
  return (
    <AutocompletePrimitive.Portal>
      <AutocompletePrimitive.Positioner
        align="start"
        sideOffset={sideOffset}
        className="isolate z-50 outline-none"
      >
        <AutocompletePrimitive.Popup
          data-slot="autocomplete-content"
          className={cn(
            'w-(--anchor-width) overflow-hidden rounded-md border border-ring bg-field text-field-foreground shadow-md',
            className,
          )}
          {...props}
        />
      </AutocompletePrimitive.Positioner>
    </AutocompletePrimitive.Portal>
  );
}

function AutocompleteList({ className, ...props }: AutocompletePrimitive.List.Props) {
  return (
    <AutocompletePrimitive.List
      data-slot="autocomplete-list"
      className={cn(
        'max-h-[min(180px,var(--available-height))] [scrollbar-width:thin] overflow-y-auto overscroll-contain outline-none',
        className,
      )}
      {...props}
    />
  );
}

function AutocompleteItem({
  className,
  ...props
}: React.ComponentProps<typeof AutocompletePrimitive.Item>) {
  return (
    <AutocompletePrimitive.Item
      data-slot="autocomplete-item"
      className={cn(
        'flex cursor-pointer items-center gap-(--space-sm) px-(--space-md) py-(--space-xs) text-sm wrap-anywhere outline-none select-none hover:bg-accent data-highlighted:bg-accent',
        className,
      )}
      {...props}
    />
  );
}

export { Autocomplete, AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompleteList };
