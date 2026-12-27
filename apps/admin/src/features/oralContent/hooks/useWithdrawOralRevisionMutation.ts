import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { withdrawOralRevision } from '~admin/features/oralContent/actions'
import { useInvalidateWork } from '~admin/features/work/hooks/useInvalidateWork'

export const useWithdrawOralRevisionMutation = (onWithdrawn: VoidFunction) => {
  const invalidateWork = useInvalidateWork()
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['withdrawOralRevision'],
    mutationFn: withdrawOralRevision,
    onSuccess: async (_, { params }) => {
      onWithdrawn()
      await Promise.all([invalidateQuestion(params.questionId), invalidateWork()])
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
