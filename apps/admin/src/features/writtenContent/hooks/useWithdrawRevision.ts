import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { withdrawWrittenRevision } from '~admin/features/writtenContent/actions'

export const useWithdrawRevision = (onWithdrawn: VoidFunction) => {
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['withdrawWrittenRevision'],
    mutationFn: withdrawWrittenRevision,
    onSuccess: async (_, { params }) => {
      onWithdrawn()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
