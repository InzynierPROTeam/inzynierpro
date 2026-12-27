import type { SubmitRecalledQuestionSetError } from '@inzpro/api-client/modules/submissions'
import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  RecalledQuestionNote,
  RecalledQuestionText,
  maxRecalledQuestionsPerSet,
  minRecalledQuestionsPerSet,
  recalledQuestionNoteMaxLength,
  recalledQuestionTextMaxLength,
  WordingCertainty,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Predicate, Schema } from 'effect'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import { recalledQuestionSetContextDefaults } from '../utils'
import { useSubmissionId } from './useSubmissionId'
import { useSubmitRecalledQuestionSetMutation } from './useSubmitRecalledQuestionSetMutation'

const recalledQuestionSchema = Schema.Struct({
  text: Schema.String.check(
    Schema.isPattern(/\S/, { message: 'Wpisz treść zapamiętanego pytania.' }),
    Schema.isMaxLength(recalledQuestionTextMaxLength, {
      message: `Treść pytania może mieć maksymalnie ${recalledQuestionTextMaxLength} znaków.`,
    }),
  ),
  wordingCertainty: Schema.String.check(
    Schema.makeFilter(Schema.is(WordingCertainty), {
      message: 'Zaznacz, jak dobrze pamiętasz to pytanie.',
    }),
  ).pipe(Schema.decodeTo(WordingCertainty)),
  note: Schema.String.check(
    Schema.isMaxLength(recalledQuestionNoteMaxLength, {
      message: `Uwaga może mieć maksymalnie ${recalledQuestionNoteMaxLength} znaków.`,
    }),
  ),
})

export const emptyRecalledQuestion: typeof recalledQuestionSchema.Encoded = {
  text: '',
  wordingCertainty: '',
  note: '',
}

const recalledQuestionSetSchema = Schema.Struct({
  qualificationPathId: QualificationPathId,
  examSessionId: ExamSessionId,
  districtChamberId: Schema.NullOr(DistrictChamberId),
  examPart: ExamPart,
  examDate: Schema.NullOr(UtcIsoDateTime),
  items: Schema.mutable(Schema.Array(recalledQuestionSchema)).check(
    Schema.isMinLength(minRecalledQuestionsPerSet, { message: 'Dodaj co najmniej jedno pytanie.' }),
    Schema.isMaxLength(maxRecalledQuestionsPerSet, {
      message: `Zestaw może mieć maksymalnie ${maxRecalledQuestionsPerSet} pytań.`,
    }),
  ),
})

const submitErrorMessage = (error: SubmitRecalledQuestionSetError | Error) => {
  if (Predicate.isTagged(error, 'RateLimitExceeded')) {
    return 'Wysłano dziś zbyt wiele zestawów pytań. Spróbuj ponownie jutro.'
  }

  return Predicate.isTagged(error, 'RecalledQuestionSetContextInvalid')
    ? 'Wybrana sesja lub izba nie pasuje do ścieżki. Sprawdź dane egzaminu.'
    : 'Nie udało się wysłać pytań. Spróbuj ponownie.'
}

const toRecalledQuestion = ({
  text,
  wordingCertainty,
  note,
}: typeof recalledQuestionSchema.Type) => ({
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
  const mutation = useSubmitRecalledQuestionSetMutation(session.user.id)
  const submissionIdFor = useSubmissionId()

  const defaultValues: typeof recalledQuestionSetSchema.Encoded = {
    ...recalledQuestionSetContextDefaults(initialPath, initialExamPart),
    items: [emptyRecalledQuestion],
  }

  return useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(recalledQuestionSetSchema) },
    onSubmit: ({ value }) => {
      const { qualificationPathId, items, ...context } =
        Schema.decodeSync(recalledQuestionSetSchema)(value)

      const set = { ...context, items: items.map(toRecalledQuestion) }

      return toast
        .promise(
          mutation.mutateAsync({
            params: { qualificationPathId },
            payload: {
              ...set,
              submissionId: submissionIdFor({ qualificationPathId, ...set }),
            },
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
