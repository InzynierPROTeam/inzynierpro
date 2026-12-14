import { Checkbox as CheckboxPrimitive } from '@ui-sdk/react/checkbox'
import { Radio as RadioPrimitive } from '@ui-sdk/react/radio'
import type * as React from 'react'
import { cn, tv, type VariantProps } from 'tailwind-variants'

import { Skeleton } from './skeleton.js'

const answerOptionTones = {
  neutral: 'neutral',
  saved: 'saved',
  primary: 'primary',
  correct: 'correct',
  missed: 'missed',
  incorrect: 'incorrect',
} as const

const answerOptionVariants = tv({
  base: 'group/answer-option bg-card text-card-foreground focus-visible:ring-ring flex w-full items-center gap-4 rounded-xl border-2 p-4 pr-6 text-left text-sm leading-relaxed transition-all outline-none focus-visible:ring-2 data-disabled:cursor-not-allowed',
  variants: {
    tone: {
      neutral:
        'data-checked:border-primary/30 data-checked:bg-primary/10 not-data-disabled:cursor-pointer not-data-checked:not-data-disabled:hover:border-primary/15 not-data-checked:not-data-disabled:hover:bg-primary/5',
      saved:
        'border-primary/10 bg-primary/2 data-checked:border-primary/30 data-checked:bg-primary/10 not-data-disabled:cursor-pointer',
      primary: 'border-primary/30 bg-primary/5',
      correct: 'border-success/30 bg-success/5',
      missed: 'border-success/20 bg-success/2',
      incorrect: 'border-destructive/30 bg-destructive/5',
    },
  },
  defaultVariants: { tone: 'neutral' },
})

const answerOptionIndicatorStyles = cn(
  'bg-muted flex size-8 shrink-0 items-center justify-center rounded-full font-medium transition-colors @max-md:hidden [&_svg]:size-4',
  'group-[[data-tone=neutral][data-checked]]/answer-option:bg-primary group-[[data-tone=neutral][data-checked]]/answer-option:text-primary-foreground',
  'group-data-[tone=saved]/answer-option:bg-primary/15 group-data-[tone=saved]/answer-option:text-primary',
  'group-[[data-tone=saved][data-checked]]/answer-option:bg-primary group-[[data-tone=saved][data-checked]]/answer-option:text-primary-foreground',
  'group-data-[tone=primary]/answer-option:bg-primary group-data-[tone=primary]/answer-option:text-primary-foreground',
  'group-data-[tone=correct]/answer-option:bg-success group-data-[tone=correct]/answer-option:text-success-foreground',
  'group-data-[tone=missed]/answer-option:bg-success/15 group-data-[tone=missed]/answer-option:text-success',
  'group-data-[tone=incorrect]/answer-option:bg-destructive group-data-[tone=incorrect]/answer-option:text-destructive-foreground',
)

type AnswerOptionVariants = VariantProps<typeof answerOptionVariants>

type AnswerOptionTone = NonNullable<AnswerOptionVariants['tone']>

type AnswerOptionProps = Omit<React.ComponentProps<typeof RadioPrimitive>, 'className'> &
  AnswerOptionVariants & { className?: string }

function AnswerOption({ className, tone = 'neutral', ...props }: AnswerOptionProps) {
  return (
    <RadioPrimitive
      data-name="answer-option"
      data-tone={tone}
      className={answerOptionVariants({ tone, className })}
      {...props}
    />
  )
}

type AnswerCheckboxOptionProps = Omit<React.ComponentProps<typeof CheckboxPrimitive>, 'className'> &
  AnswerOptionVariants & { className?: string }

function AnswerCheckboxOption({
  className,
  tone = 'neutral',
  ...props
}: AnswerCheckboxOptionProps) {
  return (
    <CheckboxPrimitive
      data-name="answer-option"
      data-tone={tone}
      className={answerOptionVariants({ tone, className })}
      {...props}
    />
  )
}

function AnswerOptionIndicator({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="answer-option-indicator"
      className={cn(answerOptionIndicatorStyles, className)}
      {...props}
    />
  )
}

function AnswerOptionText({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="answer-option-text"
      className={cn('flex-1', className)}
      {...props}
    />
  )
}

type AnswerOptionSkeletonProps = React.ComponentProps<'div'> & {
  textClassName?: string
}

function AnswerOptionSkeleton({ className, textClassName, ...props }: AnswerOptionSkeletonProps) {
  return (
    <div
      data-slot="answer-option-skeleton"
      className={answerOptionVariants({ className })}
      {...props}
    >
      <Skeleton className={cn(answerOptionIndicatorStyles, 'rounded-full')} />
      <Skeleton className={cn('my-1 h-3.5 w-full rounded-sm', textClassName)} />
    </div>
  )
}

export {
  AnswerOption,
  AnswerCheckboxOption,
  AnswerOptionIndicator,
  AnswerOptionText,
  AnswerOptionSkeleton,
  answerOptionTones,
  answerOptionVariants,
  type AnswerOptionTone,
}
