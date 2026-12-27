import { useMutation } from '@tanstack/react-query'

import { editOralCategory } from '../actions'
import { useInvalidateOralCategories } from './useInvalidateOralCategories'

export const useEditOralCategoryMutation = () => {
  const invalidate = useInvalidateOralCategories()

  return useMutation({ mutationFn: editOralCategory, onSuccess: invalidate })
}
