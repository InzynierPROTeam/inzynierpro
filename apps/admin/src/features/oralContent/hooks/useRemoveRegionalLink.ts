import { useMutation } from '@tanstack/react-query'
import { removeOralRegionalLink } from '~admin/features/oralContent/actions'

import { useInvalidateOralQuestion } from './useInvalidateOralQuestion'

export const useRemoveRegionalLink = (onRemoved: VoidFunction) => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['removeOralRegionalLink'],
    mutationFn: removeOralRegionalLink,
    onSuccess: async (_, { params }) => {
      onRemoved()
      await invalidateQuestion(params.questionId)
    },
  })
}
