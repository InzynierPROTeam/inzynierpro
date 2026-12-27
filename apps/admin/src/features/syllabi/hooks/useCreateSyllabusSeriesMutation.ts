import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { createSyllabusSeries } from '../actions'
import { useInvalidateSyllabi } from './useInvalidateSyllabi'

export const useCreateSyllabusSeriesMutation = () => {
  const invalidate = useInvalidateSyllabi()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createSyllabusSeries,
    onSuccess: async () => {
      await invalidate()
      await navigate({ to: '/syllabi/add', replace: true })
    },
  })
}
