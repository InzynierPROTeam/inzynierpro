import { useMutation } from '@tanstack/react-query'

import { assessRecall } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useAssessRecall = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['assessRecall'],
    mutationFn: assessRecall,
    onSettled: invalidateWork,
  })
}
