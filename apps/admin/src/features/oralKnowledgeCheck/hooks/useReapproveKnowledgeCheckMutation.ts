import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { reapproveKnowledgeCheck } from '~admin/features/oralKnowledgeCheck/actions'

export const useReapproveKnowledgeCheckMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['reapproveKnowledgeCheck'],
    mutationFn: reapproveKnowledgeCheck,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
