import { useMutation } from '@tanstack/react-query'

import { reorderPathDocuments } from '../actions'
import { useInvalidateSyllabi } from './useInvalidateSyllabi'

export const useReorderPathDocumentsMutation = () => {
  const invalidate = useInvalidateSyllabi()

  return useMutation({ mutationFn: reorderPathDocuments, onSuccess: invalidate })
}
