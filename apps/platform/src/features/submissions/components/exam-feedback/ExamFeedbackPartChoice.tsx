import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { examPartValues, ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import type React from 'react'
import { RadioCard } from '~platform/components/RadioCard'
import { getExamTypeIcon } from '~platform/features/onboarding/utils/icons'

import { defaultExamFeedbackPart, examFeedbackRouteApi, examPartLabels } from '../../utils'
import { ExamFeedbackNextButton } from './ExamFeedbackNextButton'
import { ExamFeedbackStepTitle } from './ExamFeedbackStep'

const examPartSchema = Schema.Struct({
  examPart: Schema.String.check(
    Schema.makeFilter(Schema.is(ExamPart), { message: 'Wybierz egzamin.' }),
  ).pipe(Schema.decodeTo(ExamPart)),
})

const titleId = 'exam-feedback-part'

type ExamFeedbackPartChoiceProps = { parts: ReadonlyArray<ExamFeedback> }

export const ExamFeedbackPartChoice: React.FC<ExamFeedbackPartChoiceProps> = ({ parts }) => {
  const navigate = examFeedbackRouteApi.useNavigate()

  const form = useForm({
    defaultValues: { examPart: defaultExamFeedbackPart(parts) ?? '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(examPartSchema) },
    onSubmit: ({ value }) =>
      navigate({
        search: { egzamin: Schema.decodeSync(examPartSchema)(value).examPart },
      }),
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  const toExamPart = (value: string) => examPartValues.find(part => part === value) ?? ''

  return (
    <form
      className="flex flex-col gap-12 pt-6"
      noValidate
      onSubmit={submit}
    >
      <ExamFeedbackStepTitle
        id={titleId}
        title="Którego egzaminu dotyczy ankieta?"
      />
      <form.Field name="examPart">
        {field => (
          <RadioGroup
            aria-labelledby={titleId}
            className="grid-cols-2"
            value={field.state.value}
            onValueChange={(value: string) => field.handleChange(toExamPart(value))}
          >
            {parts.map(({ examPart }) => (
              <RadioCard
                key={examPart}
                value={examPart}
                label={examPartLabels[examPart]}
                icon={getExamTypeIcon(examPart)}
              />
            ))}
          </RadioGroup>
        )}
      </form.Field>
      <div className="flex justify-center">
        <ExamFeedbackNextButton isSubmitting={false}>Dalej</ExamFeedbackNextButton>
      </div>
    </form>
  )
}
