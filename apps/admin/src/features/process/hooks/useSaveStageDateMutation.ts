import { useMutation } from '@tanstack/react-query'

import { saveStageDate } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useSaveStageDateMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: saveStageDate, onSuccess: invalidate })
}
