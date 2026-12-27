import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { createOralQuestion } from '~admin/features/oralContent/actions'
import { useInvalidateWork } from '~admin/features/work/hooks/useInvalidateWork'

export const useCreateOralQuestionMutation = (onCreated: (questionId: OralQuestionId) => void) => {
  const invalidateWork = useInvalidateWork()
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['createOralQuestion'],
    mutationFn: createOralQuestion,
    onSuccess: async ({ questionId }, { payload }) => {
      if (payload.recall) {
        await invalidateWork()
      }

      onCreated(questionId)
      await invalidateQuestion(questionId)
    },
  })
}
