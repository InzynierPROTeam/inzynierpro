import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { createPath } from '../actions'
import { useInvalidatePathCatalogue } from './useInvalidatePathCatalogue'

export const useCreatePathMutation = () => {
  const invalidate = useInvalidatePathCatalogue()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createPath,
    onSuccess: async () => {
      await invalidate()
      await navigate({ to: '/path-catalogue', replace: true })
    },
  })
}
