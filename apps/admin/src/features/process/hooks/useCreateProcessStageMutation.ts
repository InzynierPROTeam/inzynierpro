import { useMutation } from '@tanstack/react-query'

import { createProcessStage } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useCreateProcessStageMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: createProcessStage, onSuccess: invalidate })
}
