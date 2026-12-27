import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { createKnowledgeCheck } from '~admin/features/oralKnowledgeCheck/actions'

export const useCreateKnowledgeCheckMutation = (onCreated: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['createKnowledgeCheck'],
    mutationFn: createKnowledgeCheck,
    onSuccess: async ({ questionId }) => {
      onCreated()
      await invalidateQuestion(questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
