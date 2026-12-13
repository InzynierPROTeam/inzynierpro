import type { WrittenDraftRef } from '@inzpro/api-contracts/modules/learning-content/responses'
import { useMutation } from '@tanstack/react-query'

import { saveWrittenDraft } from '../actions'
import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useSaveDraft = (onSaved: (draft: WrittenDraftRef) => void) => {
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['saveWrittenDraft'],
    mutationFn: saveWrittenDraft,
    onSuccess: async draft => {
      onSaved(draft)
      await invalidateQuestion(draft.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
