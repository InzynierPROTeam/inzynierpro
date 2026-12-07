import { Slider } from '@inzpro/ui/components/slider'
import { revalidateLogic, useForm, useSelector } from '@tanstack/react-form'
import { Array as Arr, Schema } from 'effect'
import type React from 'react'
import { cx } from 'tailwind-variants'

import { ExamFeedbackScaleFormValues } from '../../validation'
import { ExamFeedbackNextButton } from './ExamFeedbackNextButton'
import { ExamFeedbackStep } from './ExamFeedbackStep'

const increasingKeys = new Set(['ArrowRight', 'ArrowUp'])

type ExamFeedbackScaleStepProps = {
  step: number
  title: string
  description?: string
  initialScore: number | null
  min: number
  max: number
  lowLabel: string
  highLabel: string
  onBack: () => void
  onNext: (score: number | null) => Promise<void>
}

export const ExamFeedbackScaleStep: React.FC<ExamFeedbackScaleStepProps> = ({
  step,
  title,
  description,
  initialScore,
  min,
  max,
  lowLabel,
  highLabel,
  onBack,
  onNext,
}) => {
  const titleId = `exam-feedback-scale-${step}`

  const form = useForm({
    defaultValues: { score: initialScore },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(ExamFeedbackScaleFormValues) },
    onSubmit: ({ value }) => onNext(value.score),
  })

  const isSubmitting = useSelector(form.store, state => state.isSubmitting)
  const isAnswered = useSelector(form.store, state => state.values.score !== null)

  return (
    <ExamFeedbackStep
      step={step}
      titleId={titleId}
      title={title}
      description={description}
      onBack={onBack}
      onSubmit={() => void form.handleSubmit()}
      action={
        <ExamFeedbackNextButton isSubmitting={isSubmitting}>
          {isAnswered ? 'Dalej' : 'Pomiń'}
        </ExamFeedbackNextButton>
      }
    >
      <form.Field name="score">
        {field => {
          const score = field.state.value

          const startFromMinimum = (event: React.KeyboardEvent) => {
            if (score === null && increasingKeys.has(event.key)) {
              event.preventDefault()
              event.stopPropagation()
              field.handleChange(min)
            }
          }

          return (
            <div className="flex flex-col gap-6">
              <p
                aria-hidden="true"
                className={cx(
                  'text-center text-5xl font-semibold tabular-nums',
                  score === null && 'text-muted-foreground',
                )}
              >
                {score ?? '–'}
              </p>
              <div className="flex flex-col gap-3">
                <Slider
                  aria-labelledby={titleId}
                  min={min}
                  max={max}
                  step={1}
                  value={[score ?? min - 1]}
                  onValueChange={value => field.handleChange(Arr.ensure(value)[0] ?? null)}
                  onKeyDownCapture={startFromMinimum}
                  getAriaValueText={(formatted, value) => (value < min ? 'Nie wybrano' : formatted)}
                  className={cx(
                    'py-2',
                    score === null &&
                      '**:data-[slot=slider-range]:opacity-0 **:data-[slot=slider-thumb]:opacity-0',
                  )}
                />
                <div
                  aria-hidden="true"
                  className="text-muted-foreground flex justify-between text-xs tabular-nums"
                >
                  {Arr.range(min, max).map(tick => (
                    <span
                      key={tick}
                      className={cx('w-6 text-center', tick === score && 'text-foreground')}
                    >
                      {tick}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-muted-foreground flex justify-between gap-4 text-sm">
                <span>{lowLabel}</span>
                <span className="text-end">{highLabel}</span>
              </div>
            </div>
          )
        }}
      </form.Field>
    </ExamFeedbackStep>
  )
}
