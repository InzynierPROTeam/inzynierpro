import type { ClearQuestionNoteRequest } from '@inzpro/api-client/modules/written-study'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Schema } from 'effect'
import { clearNote, saveNote } from '~platform/features/questionNotes/actions'

export const useSaveListedQuestionNoteMutation = (
  userId: UserId,
  req: ClearQuestionNoteRequest,
) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: (text: string) => {
      const trimmed = text.trim()

      return Schema.is(QuestionNoteText)(trimmed)
        ? saveNote({ params: req.params, payload: { text: trimmed } })
        : clearNote({ params: req.params })
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: writtenStudyKeys.questions(userId) }),
        client.invalidateQueries({
          queryKey: writtenStudyKeys.favorites(userId),
          refetchType: 'none',
        }),
        client.invalidateQueries({
          queryKey: mockExamKeys.reviewQuestions(userId),
          refetchType: 'none',
        }),
      ]),
  })
}
