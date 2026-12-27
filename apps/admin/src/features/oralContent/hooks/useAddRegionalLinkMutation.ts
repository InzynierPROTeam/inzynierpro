import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { addOralRegionalLink } from '~admin/features/oralContent/actions'

export const useAddRegionalLinkMutation = (onAdded: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['addOralRegionalLink'],
    mutationFn: addOralRegionalLink,
    onSuccess: async (_, { params }) => {
      onAdded()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
