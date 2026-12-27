import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { createDistrictChamber } from '../actions'

export const useCreateDistrictChamberMutation = () => {
  const invalidate = useInvalidateChambers()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createDistrictChamber,
    onSuccess: async () => {
      await navigate({ to: '/chambers', replace: true })
      await invalidate()
    },
  })
}
