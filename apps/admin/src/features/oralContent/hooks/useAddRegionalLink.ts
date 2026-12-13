import { useMutation } from '@tanstack/react-query'
import { addOralRegionalLink } from '~admin/features/oralContent/actions'

import { useInvalidateOralQuestion } from './useInvalidateOralQuestion'

export const useAddRegionalLink = (onAdded: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['addOralRegionalLink'],
    mutationFn: addOralRegionalLink,
    onSuccess: async (_, { params }) => {
      onAdded()
      await invalidateQuestion(params.questionId)
    },
  })
}
