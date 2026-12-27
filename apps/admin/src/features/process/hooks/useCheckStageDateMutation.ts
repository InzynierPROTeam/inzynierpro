import { useMutation } from '@tanstack/react-query'

import { checkStageDate } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useCheckStageDateMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: checkStageDate, onSuccess: invalidate })
}
