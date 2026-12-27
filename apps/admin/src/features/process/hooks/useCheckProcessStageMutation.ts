import { useMutation } from '@tanstack/react-query'

import { checkProcessStage } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useCheckProcessStageMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: checkProcessStage, onSuccess: invalidate })
}
