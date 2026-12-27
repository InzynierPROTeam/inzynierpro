import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { createSpecialization } from '../actions'
import { useInvalidatePathCatalogue } from './useInvalidatePathCatalogue'

export const useCreateSpecializationMutation = () => {
  const invalidate = useInvalidatePathCatalogue()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createSpecialization,
    onSuccess: async () => {
      await invalidate()
      await navigate({ to: '/specializations', replace: true })
    },
  })
}
