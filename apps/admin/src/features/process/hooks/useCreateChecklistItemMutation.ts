import { useMutation } from '@tanstack/react-query'

import { createChecklistItem } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useCreateChecklistItemMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: createChecklistItem, onSuccess: invalidate })
}
