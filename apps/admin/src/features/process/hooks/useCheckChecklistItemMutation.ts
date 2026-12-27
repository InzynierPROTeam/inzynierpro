import { useMutation } from '@tanstack/react-query'

import { checkChecklistItem } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useCheckChecklistItemMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: checkChecklistItem, onSuccess: invalidate })
}
