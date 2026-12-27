import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { removeOralRegionalLink } from '~admin/features/oralContent/actions'

export const useRemoveRegionalLinkMutation = (onRemoved: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['removeOralRegionalLink'],
    mutationFn: removeOralRegionalLink,
    onSuccess: async (_, { params }) => {
      onRemoved()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
