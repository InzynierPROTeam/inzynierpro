import { useMutation } from '@tanstack/react-query'

import { prioritizeWork } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const usePrioritizeWorkMutation = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['prioritizeWork'],
    mutationFn: prioritizeWork,
    onSettled: invalidateWork,
  })
}
