import { useMutation } from '@tanstack/react-query'

import { moveSource } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useMoveSourceMutation = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['moveSource'],
    mutationFn: moveSource,
    onSettled: invalidateWork,
  })
}
