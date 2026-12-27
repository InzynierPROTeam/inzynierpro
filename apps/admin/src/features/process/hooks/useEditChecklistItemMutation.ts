import { useMutation } from '@tanstack/react-query'

import { editChecklistItem } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useEditChecklistItemMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: editChecklistItem, onSuccess: invalidate })
}
