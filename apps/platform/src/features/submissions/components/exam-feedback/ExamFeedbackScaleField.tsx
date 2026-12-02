import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@inzpro/ui/components/field'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { Array as Arr } from 'effect'
import type React from 'react'

import type { ExamFeedbackFormApi } from '../../hooks/useExamFeedbackForm'

type ExamFeedbackScaleFieldProps = {
  form: ExamFeedbackFormApi
  name: 'difficulty' | 'usefulness' | 'npsScore'
  legend: string
  min: number
  max: number
  lowLabel: string
  highLabel: string
}

export const ExamFeedbackScaleField: React.FC<ExamFeedbackScaleFieldProps> = ({
  form,
  name,
  legend,
  min,
  max,
  lowLabel,
  highLabel,
}) => {
  const legendId = `exam-feedback-${name}`

  return (
    <form.Field name={name}>
      {field => (
        <FieldSet>
          <FieldLegend
            id={legendId}
            variant="label"
          >
            {legend}
          </FieldLegend>
          <RadioGroup
            aria-labelledby={legendId}
            className="flex flex-wrap gap-x-4 gap-y-3"
            value={field.state.value === null ? '' : String(field.state.value)}
            onValueChange={(value: string) => field.handleChange(Number(value))}
          >
            {Arr.range(min, max).map(score => (
              <Field
                key={score}
                orientation="horizontal"
                className="w-auto"
              >
                <RadioGroupItem
                  id={`${legendId}-${score}`}
                  value={String(score)}
                />
                <FieldLabel htmlFor={`${legendId}-${score}`}>{score}</FieldLabel>
              </Field>
            ))}
          </RadioGroup>
          <FieldDescription className="flex justify-between gap-4">
            <span>
              {min} – {lowLabel}
            </span>
            <span>
              {max} – {highLabel}
            </span>
          </FieldDescription>
        </FieldSet>
      )}
    </form.Field>
  )
}
