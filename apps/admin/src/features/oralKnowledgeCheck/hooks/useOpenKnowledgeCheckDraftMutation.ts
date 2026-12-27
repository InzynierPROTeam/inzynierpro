import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { openKnowledgeCheckDraft } from '~admin/features/oralKnowledgeCheck/actions'

export const useOpenKnowledgeCheckDraftMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['openKnowledgeCheckDraft'],
    mutationFn: openKnowledgeCheckDraft,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
