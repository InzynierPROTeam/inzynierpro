import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { useInvalidateWork } from '~admin/features/work/hooks/useInvalidateWork'
import { withdrawWrittenRevision } from '~admin/features/writtenContent/actions'

export const useWithdrawRevisionMutation = (onWithdrawn: VoidFunction) => {
  const invalidateWork = useInvalidateWork()
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['withdrawWrittenRevision'],
    mutationFn: withdrawWrittenRevision,
    onSuccess: async (_, { params }) => {
      onWithdrawn()
      await Promise.all([invalidateQuestion(params.questionId), invalidateWork()])
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
