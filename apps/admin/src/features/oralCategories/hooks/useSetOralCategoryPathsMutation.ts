import { useMutation } from '@tanstack/react-query'

import { setOralCategoryPaths } from '../actions'
import { useInvalidateOralCategories } from './useInvalidateOralCategories'

export const useSetOralCategoryPathsMutation = () => {
  const invalidate = useInvalidateOralCategories()

  return useMutation({ mutationFn: setOralCategoryPaths, onSuccess: invalidate })
}
