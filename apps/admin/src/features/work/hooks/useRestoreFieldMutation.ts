import { useMutation } from '@tanstack/react-query'

import { restoreField } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useRestoreFieldMutation = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['restoreField'],
    mutationFn: restoreField,
    onSettled: invalidateWork,
  })
}
