import { useMutation } from '@tanstack/react-query'
import { verifyWrittenDraft } from '~admin/features/writtenContent/actions'

import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useVerifyDraft = (onVerified?: VoidFunction) => {
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['verifyWrittenDraft'],
    mutationFn: verifyWrittenDraft,
    onSuccess: async (_, { params }) => {
      onVerified?.()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
