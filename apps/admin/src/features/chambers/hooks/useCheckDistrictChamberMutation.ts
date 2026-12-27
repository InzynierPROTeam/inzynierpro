import { useMutation } from '@tanstack/react-query'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { checkDistrictChamber } from '../actions'

export const useCheckDistrictChamberMutation = () => {
  const invalidate = useInvalidateChambers()

  return useMutation({ mutationFn: checkDistrictChamber, onSuccess: invalidate })
}
