import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { verifyWrittenDraft } from '~admin/features/writtenContent/actions'

export const useVerifyDraftMutation = (onVerified?: VoidFunction) => {
  const invalidateQuestion = useInvalidateWrittenQuestion()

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
