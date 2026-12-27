import { useMutation } from '@tanstack/react-query'

import { setCurrentEdition } from '../actions'
import { useInvalidateSourceReviews, useInvalidateSources } from './useInvalidateSources'

export const useSetCurrentEditionMutation = () => {
  const invalidateSources = useInvalidateSources()
  const invalidateWork = useInvalidateSourceReviews()

  return useMutation({
    mutationFn: setCurrentEdition,
    onSuccess: () => Promise.all([invalidateSources(), invalidateWork()]),
  })
}
