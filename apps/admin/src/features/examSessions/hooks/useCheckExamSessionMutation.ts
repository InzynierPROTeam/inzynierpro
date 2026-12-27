import { useMutation } from '@tanstack/react-query'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { checkExamSession } from '../actions'

export const useCheckExamSessionMutation = () => {
  const invalidate = useInvalidateChambers()

  return useMutation({ mutationFn: checkExamSession, onSuccess: invalidate })
}
