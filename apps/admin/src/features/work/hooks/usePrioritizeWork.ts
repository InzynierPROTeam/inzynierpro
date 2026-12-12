import { useMutation } from '@tanstack/react-query'

import { prioritizeWork } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const usePrioritizeWork = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['prioritizeWork'],
    mutationFn: prioritizeWork,
    onSuccess: invalidateWork,
  })
}
