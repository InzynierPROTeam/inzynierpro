import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { releaseWrittenDraft } from '~admin/features/writtenContent/actions'

export const useReleaseDraftMutation = () => {
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['releaseWrittenDraft'],
    mutationFn: releaseWrittenDraft,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
