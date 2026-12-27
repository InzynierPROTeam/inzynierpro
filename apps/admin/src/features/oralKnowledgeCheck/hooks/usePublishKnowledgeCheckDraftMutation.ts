import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { publishKnowledgeCheckDraft } from '~admin/features/oralKnowledgeCheck/actions'

export const usePublishKnowledgeCheckDraftMutation = (onPublished: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['publishKnowledgeCheckDraft'],
    mutationFn: publishKnowledgeCheckDraft,
    onSuccess: async (_, { params }) => {
      onPublished()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
