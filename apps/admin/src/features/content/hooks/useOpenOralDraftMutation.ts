import { useMutation } from '@tanstack/react-query'
import { openOralDraft } from '~admin/features/content/actions'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'

export const useOpenOralDraftMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['openOralDraft'],
    mutationFn: openOralDraft,
    onSuccess: ({ questionId }) => invalidateQuestion(questionId),
  })
}
