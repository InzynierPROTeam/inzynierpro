import * as ComboboxPrimitive from '@ui-sdk/react/combobox'
import { CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { cn } from 'tailwind-variants'

import { Button } from './button.js'

const Combobox = ComboboxPrimitive.Combobox

type ComboboxTriggerProps = Omit<
  React.ComponentProps<typeof ComboboxPrimitive.ComboboxTrigger>,
  'children'
> & {
  children?: React.ReactNode
}

function ComboboxTrigger({ className, children, ...props }: ComboboxTriggerProps) {
  return (
    <ComboboxPrimitive.ComboboxTrigger
      type="button"
      className={cn(
        'bg-input/50 focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 flex h-9 w-fit items-center justify-between gap-1.5 rounded-3xl border border-transparent px-3 py-2 text-sm whitespace-nowrap transition-[color,box-shadow,background-color] outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3',
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon className="text-muted-foreground pointer-events-none size-4 shrink-0" />
    </ComboboxPrimitive.ComboboxTrigger>
  )
}

function ComboboxInput({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxInput>) {
  return (
    <div
      data-slot="input-group"
      className="focus-within:border-ring flex items-center gap-2 rounded-3xl border border-transparent px-3"
    >
      <SearchIcon className="text-muted-foreground size-4 shrink-0" />
      <ComboboxPrimitive.ComboboxInput
        className={cn('h-full min-w-0 flex-1 bg-transparent text-sm outline-none', className)}
        {...props}
      />
    </div>
  )
}

function ComboboxContent({
  className,
  side = 'bottom',
  sideOffset = 6,
  align = 'start',
  alignOffset = 0,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxContent>) {
  return (
    <ComboboxPrimitive.ComboboxContent
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      data-chips="true"
      className={cn(
        'group/combobox-content text-popover-foreground ring-foreground/5 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 *:data-[slot=input-group]:border-input/30 *:data-[slot=input-group]:bg-input/50 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 bg-popover/70 **:data-[slot$=-item]:focus:bg-foreground/10 **:data-[slot$=-item]:data-highlighted:bg-foreground/10 **:data-[slot$=-separator]:bg-foreground/5 **:data-[slot$=-trigger]:focus:bg-foreground/10 **:data-[slot$=-trigger]:aria-expanded:bg-foreground/10! **:data-[variant=destructive]:focus:bg-foreground/10! **:data-[variant=destructive]:text-accent-foreground! **:data-[variant=destructive]:**:text-accent-foreground! relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+--spacing(7))] origin-(--transform-origin) animate-none! overflow-hidden rounded-3xl shadow-lg ring-1 duration-100 before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:backdrop-blur-2xl before:backdrop-saturate-150 data-[chips=true]:min-w-(--anchor-width) *:data-[slot=input-group]:m-1.5 *:data-[slot=input-group]:mb-0 *:data-[slot=input-group]:h-8 *:data-[slot=input-group]:shadow-none',
        className,
      )}
      {...props}
    />
  )
}

type ComboboxListProps = Omit<
  React.ComponentProps<typeof ComboboxPrimitive.ComboboxList>,
  'children'
> & {
  children?: React.ReactNode
}

function ComboboxList({ className, children, ...props }: ComboboxListProps) {
  return (
    <ComboboxPrimitive.ComboboxList
      className={cn(
        'no-scrollbar max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--available-height)---spacing(9)))] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 [--available-height:inherit] data-empty:p-0',
        className,
      )}
      {...props}
    >
      {children}
    </ComboboxPrimitive.ComboboxList>
  )
}

type ComboboxItemProps = Omit<
  React.ComponentProps<typeof ComboboxPrimitive.ComboboxItem>,
  'children'
> & {
  children?: React.ReactNode
}

function ComboboxItem({ className, children, ...props }: ComboboxItemProps) {
  return (
    <ComboboxPrimitive.ComboboxItem
      className={cn(
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground relative flex w-full cursor-default items-center gap-2.5 rounded-2xl py-2 ps-3 pe-8 text-sm font-medium outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ComboboxItemIndicator className="pointer-events-none absolute end-2 flex size-4 items-center justify-center">
        <CheckIcon className="pointer-events-none" />
      </ComboboxPrimitive.ComboboxItemIndicator>
    </ComboboxPrimitive.ComboboxItem>
  )
}

type ComboboxChipsProps = React.ComponentProps<typeof ComboboxPrimitive.ComboboxChips>

function ComboboxChips({ className, ...props }: ComboboxChipsProps) {
  return (
    <ComboboxPrimitive.ComboboxChips
      className={cn(
        'bg-input/50 focus-within:border-ring focus-within:ring-ring/30 has-aria-invalid:border-destructive has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:border-destructive/50 dark:has-aria-invalid:ring-destructive/40 flex min-h-9 flex-wrap items-center gap-1.5 rounded-3xl border border-transparent bg-clip-padding px-3 py-1.5 text-sm transition-[color,box-shadow,background-color] focus-within:ring-3 has-aria-invalid:ring-3 has-data-[slot=combobox-chip]:px-1.5',
        className,
      )}
      {...props}
    />
  )
}

type ComboboxChipProps = Omit<
  React.ComponentProps<typeof ComboboxPrimitive.ComboboxChip>,
  'children'
> & {
  children?: React.ReactNode
} & {
  removeLabel: string
}

function ComboboxChip({ className, children, removeLabel, ...props }: ComboboxChipProps) {
  return (
    <ComboboxPrimitive.ComboboxChip
      className={cn(
        'bg-input text-foreground dark:bg-input/60 flex h-[calc(--spacing(5.5))] w-fit max-w-full items-center justify-center gap-1 rounded-3xl px-2 text-xs font-medium whitespace-nowrap has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-data-[slot=button]:pe-0 has-data-[slot=combobox-chip-remove]:pe-0',
        className,
      )}
      {...props}
    >
      {children}

      <ComboboxPrimitive.ComboboxChipRemove
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
          />
        }
        className="-ms-1 opacity-50 hover:opacity-100"
        aria-label={removeLabel}
      >
        <XIcon className="pointer-events-none" />
      </ComboboxPrimitive.ComboboxChipRemove>
    </ComboboxPrimitive.ComboboxChip>
  )
}

type ComboboxChipsInputProps = React.ComponentProps<typeof ComboboxPrimitive.ComboboxInput>

function ComboboxChipsInput({ className, ...props }: ComboboxChipsInputProps) {
  return (
    <ComboboxPrimitive.ComboboxInput
      className={cn('min-w-16 flex-1 outline-none', className)}
      {...props}
    />
  )
}

export {
  Combobox,
  ComboboxTrigger,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
}
