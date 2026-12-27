import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { useInvalidateWork } from '~admin/features/work/hooks/useInvalidateWork'
import { createWrittenQuestion } from '~admin/features/writtenContent/actions'

export const useCreateQuestionMutation = (onCreated: (questionId: WrittenQuestionId) => void) => {
  const invalidateWork = useInvalidateWork()
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['createWrittenQuestion'],
    mutationFn: createWrittenQuestion,
    onSuccess: async ({ questionId }, { payload }) => {
      if (payload.recall) {
        await invalidateWork()
      }

      onCreated(questionId)
      await invalidateQuestion(questionId)
    },
  })
}
