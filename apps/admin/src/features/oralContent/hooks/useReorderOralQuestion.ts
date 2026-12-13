import { useMutation } from '@tanstack/react-query'
import { reorderOralQuestion } from '~admin/features/oralContent/actions'

import { useInvalidateOralQuestion } from './useInvalidateOralQuestion'

export const useReorderOralQuestion = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['reorderOralQuestion'],
    mutationFn: reorderOralQuestion,
    onSuccess: (_, { params, payload }) =>
      Promise.all([invalidateQuestion(params.questionId), invalidateQuestion(payload.neighborId)]),
  })
}
