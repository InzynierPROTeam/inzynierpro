import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { verifyOralDraft } from '~admin/features/oralContent/actions'

export const useVerifyOralDraftMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['verifyOralDraft'],
    mutationFn: verifyOralDraft,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
