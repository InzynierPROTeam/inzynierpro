import type { SubmitRecalledQuestionSetError } from '@inzpro/api-client/modules/submissions'
import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import {
  RecalledQuestionNote,
  RecalledQuestionText,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Predicate, Schema } from 'effect'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import { recalledQuestionSetContextDefaults } from '../utils'
import {
  emptyRecalledQuestion,
  type RecalledQuestionFormValues,
  RecalledQuestionSetFormValues,
} from '../validation'
import { useSubmitRecalledQuestionSet } from './useSubmitRecalledQuestionSet'

const submitErrorMessage = (error: SubmitRecalledQuestionSetError | Error) => {
  if (Predicate.isTagged(error, 'RateLimitExceeded')) {
    return 'Wysłano dziś zbyt wiele zestawów pytań. Spróbuj ponownie jutro.'
  }

  return Predicate.isTagged(error, 'RecalledQuestionSetContextInvalid')
    ? 'Wybrana sesja lub izba nie pasuje do ścieżki. Sprawdź dane egzaminu.'
    : 'Nie udało się wysłać pytań. Spróbuj ponownie.'
}

const toRecalledQuestion = ({ text, wordingCertainty, note }: RecalledQuestionFormValues) => ({
  text: RecalledQuestionText.make(text.trim()),
  wordingCertainty,
  note: note.trim() === '' ? null : RecalledQuestionNote.make(note.trim()),
})

export const useRecalledQuestionSetForm = (
  initialPath: UserQualificationPath,
  initialExamPart: ExamPart,
  onDone: () => void,
) => {
  const { session } = authenticatedRouteApi.useRouteContext()
  const mutation = useSubmitRecalledQuestionSet(session.user.id)

  const defaultValues: typeof RecalledQuestionSetFormValues.Encoded = {
    ...recalledQuestionSetContextDefaults(initialPath, initialExamPart),
    items: [emptyRecalledQuestion],
  }

  return useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(RecalledQuestionSetFormValues) },
    onSubmit: ({ value }) => {
      const { qualificationPathId, items, ...context } = Schema.decodeSync(
        RecalledQuestionSetFormValues,
      )(value)

      return toast
        .promise(
          mutation.mutateAsync({
            params: { qualificationPathId },
            payload: { ...context, items: items.map(toRecalledQuestion) },
          }),
          {
            loading: { title: 'Wysyłanie pytań...' },
            success: () => ({
              title: 'Dziękujemy za przesłanie pytań.',
              description: 'Zestaw znajdziesz w profilu, w „Moich zgłoszeniach”.',
            }),
            error: (error: SubmitRecalledQuestionSetError | Error) => ({
              title: submitErrorMessage(error),
            }),
          },
        )
        .then(onDone, () => undefined)
    },
  })
}

export type RecalledQuestionSetFormApi = ReturnType<typeof useRecalledQuestionSetForm>
