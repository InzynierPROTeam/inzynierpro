import { useMutation } from '@tanstack/react-query'

import { detachSource } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useDetachSource = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['detachSource'],
    mutationFn: detachSource,
    onSettled: invalidateWork,
  })
}
