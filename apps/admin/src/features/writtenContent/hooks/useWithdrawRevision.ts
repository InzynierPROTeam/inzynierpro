import { useMutation } from '@tanstack/react-query'
import { withdrawWrittenRevision } from '~admin/features/writtenContent/actions'

import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useWithdrawRevision = (onWithdrawn: VoidFunction) => {
  const invalidateQuestion = useInvalidateQuestion()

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
