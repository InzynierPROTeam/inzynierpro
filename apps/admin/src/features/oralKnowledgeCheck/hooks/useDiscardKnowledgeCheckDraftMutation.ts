import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { discardKnowledgeCheckDraft } from '~admin/features/oralKnowledgeCheck/actions'

export const useDiscardKnowledgeCheckDraftMutation = (onDiscarded: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['discardKnowledgeCheckDraft'],
    mutationFn: discardKnowledgeCheckDraft,
    onSuccess: async (_, { params }) => {
      onDiscarded()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
