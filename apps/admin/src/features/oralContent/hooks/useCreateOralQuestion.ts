import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { useMutation } from '@tanstack/react-query'
import { createOralQuestion } from '~admin/features/oralContent/actions'

import { useInvalidateOralQuestion } from './useInvalidateOralQuestion'

export const useCreateOralQuestion = (onCreated: (questionId: OralQuestionId) => void) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['createOralQuestion'],
    mutationFn: createOralQuestion,
    onSuccess: async ({ questionId }) => {
      onCreated(questionId)
      await invalidateQuestion(questionId)
    },
  })
}
