import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { createOralCategory } from '../actions'
import { useInvalidateOralCategories } from './useInvalidateOralCategories'

export const useCreateOralCategoryMutation = () => {
  const invalidate = useInvalidateOralCategories()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createOralCategory,
    onSuccess: async ({ id }) => {
      await invalidate()
      await navigate({
        to: '/oral-categories/$categoryId',
        params: { categoryId: id },
        replace: true,
      })
    },
  })
}
