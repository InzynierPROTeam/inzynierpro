import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { reorderOralQuestion } from '~admin/features/oralContent/actions'

export const useReorderOralQuestionMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['reorderOralQuestion'],
    mutationFn: reorderOralQuestion,
    onSuccess: (_, { params, payload }) =>
      Promise.all([invalidateQuestion(params.questionId), invalidateQuestion(payload.neighborId)]),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
