import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { createExamSession } from '../actions'

export const useCreateExamSessionMutation = () => {
  const invalidate = useInvalidateChambers()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createExamSession,
    onSuccess: async () => {
      await navigate({ to: '/exam-sessions', replace: true })
      await invalidate()
    },
  })
}
