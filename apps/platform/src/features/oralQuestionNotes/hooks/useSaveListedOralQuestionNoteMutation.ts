import type { ClearOralQuestionNoteRequest } from '@inzpro/api-client/modules/oral-study'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Schema } from 'effect'
import { clearOralNote, saveOralNote } from '~platform/features/oralQuestionNotes/actions'

export const useSaveListedOralQuestionNoteMutation = (
  userId: UserId,
  req: ClearOralQuestionNoteRequest,
) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: (text: string) => {
      const trimmed = text.trim()

      return Schema.is(QuestionNoteText)(trimmed)
        ? saveOralNote({ params: req.params, payload: { text: trimmed } })
        : clearOralNote({ params: req.params })
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: oralStudyKeys.oralQuestions(userId) }),
        client.invalidateQueries({
          queryKey: oralStudyKeys.oralFavorites(userId),
          refetchType: 'none',
        }),
      ]),
  })
}
