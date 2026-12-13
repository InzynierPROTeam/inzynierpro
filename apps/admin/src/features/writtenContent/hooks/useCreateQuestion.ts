import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { useMutation } from '@tanstack/react-query'
import { createWrittenQuestion } from '~admin/features/writtenContent/actions'

import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useCreateQuestion = (onCreated: (questionId: WrittenQuestionId) => void) => {
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['createWrittenQuestion'],
    mutationFn: createWrittenQuestion,
    onSuccess: async ({ questionId }) => {
      onCreated(questionId)
      await invalidateQuestion(questionId)
    },
  })
}
