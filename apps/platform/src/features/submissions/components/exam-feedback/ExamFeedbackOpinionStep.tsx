import type { ExamFeedbackAnswers } from '@inzpro/api-contracts/modules/submissions/requests'
import {
  ExamFeedbackOpinion,
  ExamFeedbackSuggestions,
  examFeedbackTextMaxLength,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { revalidateLogic, useForm, useSelector } from '@tanstack/react-form'
import { Schema } from 'effect'
import type React from 'react'

import { ExamFeedbackNextButton } from './ExamFeedbackNextButton'
import { ExamFeedbackStep } from './ExamFeedbackStep'

const feedbackText = Schema.String.check(
  Schema.isMaxLength(examFeedbackTextMaxLength, {
    message: `Odpowiedź może mieć maksymalnie ${examFeedbackTextMaxLength} znaków.`,
  }),
)

const opinionSchema = Schema.Struct({
  opinion: feedbackText,
  opinionQuoteConsent: Schema.Boolean,
  suggestions: feedbackText,
})

const optionalText = <T,>(text: string, make: (trimmed: string) => T) =>
  text.trim() === '' ? null : make(text.trim())

type ExamFeedbackOpinionStepProps = {
  step: number
  initialAnswers: ExamFeedbackAnswers
  onBack: () => void
  onNext: (answers: Partial<ExamFeedbackAnswers>) => Promise<void>
}

export const ExamFeedbackOpinionStep: React.FC<ExamFeedbackOpinionStepProps> = ({
  step,
  initialAnswers,
  onBack,
  onNext,
}) => {
  const form = useForm({
    defaultValues: {
      opinion: initialAnswers.opinion ?? '',
      opinionQuoteConsent: initialAnswers.opinionQuoteConsent,
      suggestions: initialAnswers.suggestions ?? '',
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(opinionSchema) },
    onSubmit: ({ value }) =>
      onNext({
        opinion: optionalText(value.opinion, text => ExamFeedbackOpinion.make(text)),
        opinionQuoteConsent: value.opinionQuoteConsent,
        suggestions: optionalText(value.suggestions, text => ExamFeedbackSuggestions.make(text)),
      }),
  })

  const isSubmitting = useSelector(form.store, state => state.isSubmitting)

  return (
    <ExamFeedbackStep
      step={step}
      titleId="exam-feedback-opinion-title"
      title="Twoja opinia o platformie"
      description="Napisz, co pomogło Ci w przygotowaniach i co możemy zrobić lepiej."
      onBack={onBack}
      onSubmit={() => void form.handleSubmit()}
      action={<ExamFeedbackNextButton isSubmitting={isSubmitting}>Zakończ</ExamFeedbackNextButton>}
    >
      <FieldGroup>
        <FieldGroup className="gap-3!">
          <form.Field name="opinion">
            {field => (
              <Field data-invalid={!field.state.meta.isValid}>
                <FieldLabel htmlFor="exam-feedback-opinion">
                  Co pomogło Ci w przygotowaniach?
                </FieldLabel>
                <Textarea
                  id="exam-feedback-opinion"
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
        </FieldGroup>
        <form.Field name="suggestions">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor="exam-feedback-suggestions">Co możemy poprawić?</FieldLabel>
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
      </FieldGroup>
    </ExamFeedbackStep>
  )
}
