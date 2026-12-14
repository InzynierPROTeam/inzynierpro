import type { ExamFeedbackAnswers } from '@inzpro/api-contracts/modules/submissions/requests'
import {
  DeclaredExamResult,
  declaredExamResultValues,
  failedExamResult,
  passedExamResult,
  pendingExamResult,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { revalidateLogic, useForm, useSelector } from '@tanstack/react-form'
import { Schema } from 'effect'
import { CircleCheck, CircleX, Hourglass, type LucideIcon } from 'lucide-react'
import type React from 'react'
import { RadioCard } from '~platform/components/RadioCard'

import { declaredExamResultLabels } from '../../utils'
import { ExamFeedbackNextButton } from './ExamFeedbackNextButton'
import { ExamFeedbackStep } from './ExamFeedbackStep'

const resultSchema = Schema.Struct({ declaredResult: Schema.NullOr(DeclaredExamResult) })

const declaredResultIcons = {
  [passedExamResult]: CircleCheck,
  [failedExamResult]: CircleX,
  [pendingExamResult]: Hourglass,
} satisfies Record<DeclaredExamResult, LucideIcon>

const titleId = 'exam-feedback-result'

type ExamFeedbackResultStepProps = {
  step: number
  examName: string
  initialResult: DeclaredExamResult | null
  onNext: (answers: Partial<ExamFeedbackAnswers>) => Promise<void>
}

export const ExamFeedbackResultStep: React.FC<ExamFeedbackResultStepProps> = ({
  step,
  examName,
  initialResult,
  onNext,
}) => {
  const form = useForm({
    defaultValues: { declaredResult: initialResult },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(resultSchema) },
    onSubmit: ({ value }) => onNext({ declaredResult: value.declaredResult }),
  })

  const isSubmitting = useSelector(form.store, state => state.isSubmitting)
  const isAnswered = useSelector(form.store, state => state.values.declaredResult !== null)

  const toResult = (value: string) =>
    declaredExamResultValues.find(result => result === value) ?? null

  return (
    <ExamFeedbackStep
      step={step}
      titleId={titleId}
      title="Jaki jest wynik Twojego egzaminu?"
      description={`${examName}. Możesz zmienić odpowiedź, gdy poznasz wynik.`}
      onSubmit={() => void form.handleSubmit()}
      action={
        <ExamFeedbackNextButton isSubmitting={isSubmitting}>
          {isAnswered ? 'Dalej' : 'Pomiń'}
        </ExamFeedbackNextButton>
      }
    >
      <form.Field name="declaredResult">
        {field => (
          <RadioGroup
            aria-labelledby={titleId}
            className="@lg:grid-cols-3"
            value={field.state.value ?? ''}
            onValueChange={(value: string) => field.handleChange(toResult(value))}
          >
            {declaredExamResultValues.map(result => (
              <RadioCard
                key={result}
                value={result}
                label={declaredExamResultLabels[result]}
                icon={declaredResultIcons[result]}
              />
            ))}
          </RadioGroup>
        )}
      </form.Field>
    </ExamFeedbackStep>
  )
}
