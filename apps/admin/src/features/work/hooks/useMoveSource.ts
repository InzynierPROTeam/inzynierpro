import { useMutation } from '@tanstack/react-query'

import { moveSource } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useMoveSource = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['moveSource'],
    mutationFn: moveSource,
    onSuccess: invalidateWork,
  })
}
