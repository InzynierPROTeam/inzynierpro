import { useMutation } from '@tanstack/react-query'

import { redactField } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useRedactField = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['redactField'],
    mutationFn: redactField,
    onSuccess: invalidateWork,
  })
}
