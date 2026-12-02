import { examFeedbackTextMaxLength } from '@inzpro/domain/modules/submissions/exam-feedback'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import type React from 'react'

import type { ExamFeedbackFormApi } from '../../hooks/useExamFeedbackForm'

type ExamFeedbackOpinionFieldsProps = {
  form: ExamFeedbackFormApi
}

export const ExamFeedbackOpinionFields: React.FC<ExamFeedbackOpinionFieldsProps> = ({ form }) => (
  <>
    <form.Field name="opinion">
      {field => (
        <Field data-invalid={!field.state.meta.isValid}>
          <FieldLabel htmlFor="exam-feedback-opinion">
            Twoja opinia o platformie (opcjonalnie)
          </FieldLabel>
          <Textarea
            id="exam-feedback-opinion"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={event => field.handleChange(event.target.value)}
            aria-invalid={!field.state.meta.isValid}
            placeholder="Co pomogło Ci w przygotowaniach?"
          />
          <FieldDescription className="text-2xs text-right">
            {field.state.value.length}/{examFeedbackTextMaxLength} znaków
          </FieldDescription>
          <FieldError errors={field.state.meta.errors} />
        </Field>
      )}
    </form.Field>
    <form.Field name="opinionQuoteConsent">
      {field => (
        <Field orientation="horizontal">
          <Checkbox
            id="exam-feedback-quote-consent"
            checked={field.state.value}
            onCheckedChange={checked => field.handleChange(checked)}
          />
          <FieldLabel htmlFor="exam-feedback-quote-consent">
            Zgadzam się na cytowanie mojej opinii
          </FieldLabel>
        </Field>
      )}
    </form.Field>
    <form.Field name="suggestions">
      {field => (
        <Field data-invalid={!field.state.meta.isValid}>
          <FieldLabel htmlFor="exam-feedback-suggestions">
            Co możemy poprawić? (opcjonalnie)
          </FieldLabel>
          <Textarea
            id="exam-feedback-suggestions"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={event => field.handleChange(event.target.value)}
            aria-invalid={!field.state.meta.isValid}
          />
          <FieldDescription className="text-2xs text-right">
            {field.state.value.length}/{examFeedbackTextMaxLength} znaków
          </FieldDescription>
          <FieldError errors={field.state.meta.errors} />
        </Field>
      )}
    </form.Field>
  </>
)
