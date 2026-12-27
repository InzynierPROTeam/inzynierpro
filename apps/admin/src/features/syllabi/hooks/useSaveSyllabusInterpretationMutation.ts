import { useMutation } from '@tanstack/react-query'

import { saveSyllabusInterpretation } from '../actions'
import { useInvalidateSyllabi } from './useInvalidateSyllabi'

export const useSaveSyllabusInterpretationMutation = () => {
  const invalidate = useInvalidateSyllabi()

  return useMutation({
    mutationFn: saveSyllabusInterpretation,
    onSuccess: invalidate,
  })
}
