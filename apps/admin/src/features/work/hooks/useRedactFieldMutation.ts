import { useMutation } from '@tanstack/react-query'

import { redactField } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useRedactFieldMutation = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['redactField'],
    mutationFn: redactField,
    onSettled: invalidateWork,
  })
}
