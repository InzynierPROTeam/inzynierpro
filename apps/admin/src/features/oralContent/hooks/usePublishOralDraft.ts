import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { publishOralDraft } from '~admin/features/oralContent/actions'

export const usePublishOralDraft = (onPublished: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['publishOralDraft'],
    mutationFn: publishOralDraft,
    onSuccess: async (_, { params }) => {
      onPublished()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
