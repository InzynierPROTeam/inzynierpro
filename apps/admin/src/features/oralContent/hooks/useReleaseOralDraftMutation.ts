import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { releaseOralDraft } from '~admin/features/oralContent/actions'

export const useReleaseOralDraftMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['releaseOralDraft'],
    mutationFn: releaseOralDraft,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
