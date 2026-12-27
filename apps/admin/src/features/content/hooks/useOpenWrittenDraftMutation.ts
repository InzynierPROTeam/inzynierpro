import { useMutation } from '@tanstack/react-query'
import { openWrittenDraft } from '~admin/features/content/actions'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'

export const useOpenWrittenDraftMutation = () => {
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['openWrittenDraft'],
    mutationFn: openWrittenDraft,
    onSuccess: ({ questionId }) => invalidateQuestion(questionId),
  })
}
