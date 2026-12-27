import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { createSyllabusEdition } from '../actions'
import { useInvalidateSyllabi } from './useInvalidateSyllabi'

export const useCreateSyllabusEditionMutation = () => {
  const invalidate = useInvalidateSyllabi()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createSyllabusEdition,
    onSuccess: async ({ id }) => {
      await invalidate()
      await navigate({ to: '/syllabi/$editionId', params: { editionId: id }, replace: true })
    },
  })
}
