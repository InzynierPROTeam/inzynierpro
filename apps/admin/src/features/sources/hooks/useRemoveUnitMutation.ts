import { useMutation } from '@tanstack/react-query'

import { removeUnit } from '../actions'
import { removalKey } from '../utils'
import { useInvalidateSourceReviews, useInvalidateSources } from './useInvalidateSources'

export const useRemoveUnitMutation = ({
  editionId,
  close,
}: {
  editionId: string
  close: () => void
}) => {
  const invalidate = useInvalidateSources()
  const invalidateWork = useInvalidateSourceReviews()

  return useMutation({
    mutationKey: removalKey(editionId),
    mutationFn: removeUnit,
    onSuccess: async () => {
      await Promise.all([invalidate(), invalidateWork()])
      close()
    },
  })
}
