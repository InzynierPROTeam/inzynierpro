import {
  Accordion as AccordionPrimitive,
  AccordionHeader,
  AccordionItem as AccordionItemPrimitive,
  AccordionPanel,
  AccordionTrigger as AccordionTriggerPrimitive,
} from '@ui-sdk/react/accordion'
import { ChevronDownIcon } from 'lucide-react'
import type * as React from 'react'
import { cn } from 'tailwind-variants'

function Accordion({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive>) {
  return (
    <AccordionPrimitive
      className={cn('flex w-full flex-col', className)}
      {...props}
    />
  )
}

function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionItemPrimitive>) {
  return (
    <AccordionItemPrimitive
      className={cn('not-last:border-b', className)}
      {...props}
    />
  )
}

type AccordionTriggerProps = Omit<
  React.ComponentProps<typeof AccordionTriggerPrimitive>,
  'children'
> & {
  children?: React.ReactNode
}

function AccordionTrigger({ className, children, ...props }: AccordionTriggerProps) {
  return (
    <AccordionHeader className="flex">
      <AccordionTriggerPrimitive
        className={cn(
          'group/accordion-trigger focus-visible:ring-ring/50 flex flex-1 items-center justify-between gap-6 rounded-md py-4 text-left text-sm font-medium transition-all outline-none focus-visible:ring-3 aria-disabled:pointer-events-none aria-disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none size-4 shrink-0 transition-transform duration-200 group-aria-expanded/accordion-trigger:rotate-180"
        />
      </AccordionTriggerPrimitive>
    </AccordionHeader>
  )
}

type AccordionContentProps = Omit<React.ComponentProps<typeof AccordionPanel>, 'children'> & {
  children?: React.ReactNode
}

function AccordionContent({ className, children, ...props }: AccordionContentProps) {
  return (
    <AccordionPanel
      className="h-(--accordion-panel-height) overflow-hidden text-sm transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0"
      {...props}
    >
      <div className={cn('pb-4', className)}>{children}</div>
    </AccordionPanel>
  )
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger }
