import { useMutation } from '@tanstack/react-query'

import { editProcessStage } from '../actions'
import { useInvalidateProcess } from './useInvalidateProcess'

export const useEditProcessStageMutation = () => {
  const invalidate = useInvalidateProcess()

  return useMutation({ mutationFn: editProcessStage, onSuccess: invalidate })
}
