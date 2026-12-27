import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { saveKnowledgeCheckDraft } from '~admin/features/oralKnowledgeCheck/actions'

export const useSaveKnowledgeCheckDraftMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['saveKnowledgeCheckDraft'],
    mutationFn: saveKnowledgeCheckDraft,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
