import { useMutation } from '@tanstack/react-query'

import { assignWork } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useAssignWork = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['assignWork'],
    mutationFn: assignWork,
    onSuccess: invalidateWork,
  })
}
