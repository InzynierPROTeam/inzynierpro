import { useMutation } from '@tanstack/react-query'

import { deleteStageDate } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useDeleteStageDateMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: deleteStageDate, onSuccess: invalidate })
}
