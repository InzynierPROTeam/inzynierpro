import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { deleteDistrictChamber } from '../actions'

export const useDeleteDistrictChamberMutation = () => {
  const invalidate = useInvalidateChambers()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: deleteDistrictChamber,
    onSuccess: async () => {
      await navigate({ to: '/chambers', replace: true })
      await invalidate()
    },
  })
}
