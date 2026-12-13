import {
  Tree as TreePrimitive,
  TreeGroup as TreeGroupPrimitive,
  TreeItem as TreeItemPrimitive,
  TreeItemCheckbox as TreeItemCheckboxPrimitive,
  TreeItemIndicator as TreeItemIndicatorPrimitive,
  TreeItemLabel as TreeItemLabelPrimitive,
  type TreeMode,
  type TreeProps,
} from '@ui-sdk/react/tree'
import { CheckIcon, ChevronRightIcon, MinusIcon } from 'lucide-react'
import type * as React from 'react'
import { cn } from 'tailwind-variants'

function Tree<Mode extends TreeMode = 'single'>({ className, ...props }: TreeProps<Mode>) {
  return (
    <TreePrimitive<Mode>
      className={cn('flex w-full flex-col', className)}
      {...props}
    />
  )
}

function TreeItem({ className, ...props }: React.ComponentProps<typeof TreeItemPrimitive>) {
  return (
    <TreeItemPrimitive
      className={cn('flex flex-col outline-none', className)}
      {...props}
    />
  )
}

function TreeItemRow({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="tree-row"
      className={cn(
        'hover:bg-muted/60 [[role=treeitem]:focus-visible>&]:ring-ring/50 flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm select-none [[role=treeitem]:focus-visible>&]:ring-3 [[role=treeitem]:focus-visible>&]:ring-inset',
        className,
      )}
      {...props}
    />
  )
}

function TreeItemIndicator({
  className,
  ...props
}: React.ComponentProps<typeof TreeItemIndicatorPrimitive>) {
  return (
    <TreeItemIndicatorPrimitive
      className={cn(
        'text-muted-foreground flex size-4 shrink-0 items-center justify-center transition-transform duration-200 not-data-branch:invisible data-expanded:rotate-90 motion-reduce:transition-none',
        className,
      )}
      {...props}
    >
      <ChevronRightIcon
        aria-hidden="true"
        className="size-4"
      />
    </TreeItemIndicatorPrimitive>
  )
}

function TreeItemCheckbox({
  className,
  ...props
}: React.ComponentProps<typeof TreeItemCheckboxPrimitive>) {
  return (
    <TreeItemCheckboxPrimitive
      className={cn(
        'group/tree-checkbox bg-input/90 data-checked:bg-primary data-checked:text-primary-foreground data-indeterminate:bg-primary data-indeterminate:text-primary-foreground flex size-4 shrink-0 items-center justify-center rounded-[5px] data-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <CheckIcon
        aria-hidden="true"
        className="hidden size-3.5 group-data-checked/tree-checkbox:block"
      />
      <MinusIcon
        aria-hidden="true"
        className="hidden size-3.5 group-data-indeterminate/tree-checkbox:block"
      />
    </TreeItemCheckboxPrimitive>
  )
}

function TreeItemLabel({
  className,
  ...props
}: React.ComponentProps<typeof TreeItemLabelPrimitive>) {
  return (
    <TreeItemLabelPrimitive
      className={cn('min-w-0 flex-1', className)}
      {...props}
    />
  )
}

function TreeGroup({ className, ...props }: React.ComponentProps<typeof TreeGroupPrimitive>) {
  return (
    <TreeGroupPrimitive
      className={cn(
        'ms-4 flex h-(--tree-group-height) flex-col overflow-hidden border-s ps-2 transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none',
        className,
      )}
      {...props}
    />
  )
}

export {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  TreeItemIndicator,
  TreeItemLabel,
  TreeItemRow,
}
