import { declaredExamResultValues } from '@inzpro/domain/modules/submissions/exam-feedback'
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@inzpro/ui/components/field'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import type React from 'react'

import type { ExamFeedbackFormApi } from '../../hooks/useExamFeedbackForm'
import { declaredExamResultLabels } from '../../utils'

type DeclaredExamResultFieldProps = {
  form: ExamFeedbackFormApi
}

export const DeclaredExamResultField: React.FC<DeclaredExamResultFieldProps> = ({ form }) => (
  <form.Field name="declaredResult">
    {field => (
      <FieldSet>
        <FieldLegend
          id="exam-feedback-result"
          variant="label"
        >
          Jaki jest wynik Twojego egzaminu?
        </FieldLegend>
        <FieldDescription>
          To Twoja deklaracja. Możesz ją zmienić, gdy poznasz wynik.
        </FieldDescription>
        <RadioGroup
          aria-labelledby="exam-feedback-result"
          value={field.state.value ?? ''}
          onValueChange={(value: string) =>
            field.handleChange(declaredExamResultValues.find(result => result === value) ?? null)
          }
        >
          {declaredExamResultValues.map(result => (
            <Field
              key={result}
              orientation="horizontal"
            >
              <RadioGroupItem
                id={`exam-feedback-result-${result}`}
                value={result}
              />
              <FieldLabel htmlFor={`exam-feedback-result-${result}`}>
                {declaredExamResultLabels[result]}
              </FieldLabel>
            </Field>
          ))}
        </RadioGroup>
      </FieldSet>
    )}
  </form.Field>
)
