import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { withdrawOralRevision } from '~admin/features/oralContent/actions'

export const useWithdrawOralRevision = (onWithdrawn: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['withdrawOralRevision'],
    mutationFn: withdrawOralRevision,
    onSuccess: async (_, { params }) => {
      onWithdrawn()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
