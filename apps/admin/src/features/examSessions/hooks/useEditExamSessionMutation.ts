import { useMutation } from '@tanstack/react-query'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { editExamSession } from '../actions'

export const useEditExamSessionMutation = () => {
  const invalidate = useInvalidateChambers()

  return useMutation({ mutationFn: editExamSession, onSuccess: invalidate })
}
