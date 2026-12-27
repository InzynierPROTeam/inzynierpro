import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { withdrawKnowledgeCheckRevision } from '~admin/features/oralKnowledgeCheck/actions'

export const useWithdrawKnowledgeCheckRevisionMutation = (onWithdrawn: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['withdrawKnowledgeCheckRevision'],
    mutationFn: withdrawKnowledgeCheckRevision,
    onSuccess: async (_, { params }) => {
      onWithdrawn()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
