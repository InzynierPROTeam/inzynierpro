import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { deleteExamSession } from '../actions'

export const useDeleteExamSessionMutation = () => {
  const invalidate = useInvalidateChambers()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: deleteExamSession,
    onSuccess: async () => {
      await navigate({ to: '/exam-sessions', replace: true })
      await invalidate()
    },
  })
}
