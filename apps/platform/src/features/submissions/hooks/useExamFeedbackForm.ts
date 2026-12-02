import type { ExamFeedbackAnswers } from '@inzpro/api-contracts/modules/submissions/requests'
import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import {
  ExamFeedbackOpinion,
  ExamFeedbackSuggestions,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Option, Schema } from 'effect'
import { useRef } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { examFeedbackErrorMessage } from '../utils'
import { ExamFeedbackFormValues } from '../validation'
import { useSaveExamFeedback } from './useSaveExamFeedback'

const optionalText = <T>(text: string, make: (trimmed: string) => T) =>
  text.trim() === '' ? null : make(text.trim())

const toAnswers = (values: ExamFeedbackFormValues): ExamFeedbackAnswers => ({
  declaredResult: values.declaredResult,
  difficulty: values.difficulty,
  usefulness: values.usefulness,
  npsScore: values.npsScore,
  opinion: optionalText(values.opinion, text => ExamFeedbackOpinion.make(text)),
  opinionQuoteConsent: values.opinionQuoteConsent,
  suggestions: optionalText(values.suggestions, text => ExamFeedbackSuggestions.make(text)),
})

const toFormValues = (answers: ExamFeedbackAnswers): typeof ExamFeedbackFormValues.Encoded => ({
  ...answers,
  opinion: answers.opinion ?? '',
  suggestions: answers.suggestions ?? '',
})

export const useExamFeedbackForm = (feedback: ExamFeedback) => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()
  const mutation = useSaveExamFeedback(session.user.id, feedback)
  const savedAnswers = useRef(JSON.stringify(feedback.answers))

  const save = (values: typeof ExamFeedbackFormValues.Encoded) => {
    const decoded = Schema.decodeOption(ExamFeedbackFormValues)(values)

    if (Option.isNone(decoded)) {
      return
    }

    const answers = toAnswers(decoded.value)
    const serialized = JSON.stringify(answers)

    if (serialized === savedAnswers.current) {
      return
    }

    savedAnswers.current = serialized

    mutation.mutate(
      {
        params: { qualificationPathId: selectedPath.id, examPart: feedback.examPart },
        payload: { examSessionId: feedback.examSession.id, answers },
      },
      {
        onError: error => {
          savedAnswers.current = ''
          toast.add({
            type: 'error',
            title: examFeedbackErrorMessage(
              error,
              'Nie udało się zapisać odpowiedzi. Spróbuj ponownie.',
            ),
          })
        },
      },
    )
  }

  const form = useForm({
    defaultValues: toFormValues(feedback.answers),
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(ExamFeedbackFormValues) },
    listeners: {
      onChange: ({ formApi }) => save(formApi.state.values),
      onChangeDebounceMs: 500,
    },
  })

  return { form, saveAnswers: () => save(form.state.values) }
}

export type ExamFeedbackFormApi = ReturnType<typeof useExamFeedbackForm>['form']
