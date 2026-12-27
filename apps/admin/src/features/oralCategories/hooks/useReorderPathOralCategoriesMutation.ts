import { useMutation } from '@tanstack/react-query'

import { reorderPathOralCategories } from '../actions'
import { useInvalidateOralCategories } from './useInvalidateOralCategories'

export const useReorderPathOralCategoriesMutation = () => {
  const invalidate = useInvalidateOralCategories()

  return useMutation({ mutationFn: reorderPathOralCategories, onSuccess: invalidate })
}
