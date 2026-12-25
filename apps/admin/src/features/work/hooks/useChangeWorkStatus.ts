import { useMutation } from '@tanstack/react-query'

import { changeWorkStatus } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useChangeWorkStatus = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['changeWorkStatus'],
    mutationFn: changeWorkStatus,
    onSettled: invalidateWork,
  })
}
