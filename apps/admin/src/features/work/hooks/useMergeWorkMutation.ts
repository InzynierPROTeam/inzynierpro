import { useMutation } from '@tanstack/react-query'

import { mergeWork } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useMergeWorkMutation = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['mergeWork'],
    mutationFn: mergeWork,
    onSettled: invalidateWork,
  })
}
