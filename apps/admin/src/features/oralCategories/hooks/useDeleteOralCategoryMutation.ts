import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { deleteOralCategory } from '../actions'
import { useInvalidateOralCategories } from './useInvalidateOralCategories'

export const useDeleteOralCategoryMutation = () => {
  const invalidate = useInvalidateOralCategories()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: deleteOralCategory,
    onSuccess: async () => {
      await navigate({ to: '/oral-categories', replace: true })
      await invalidate()
    },
  })
}
