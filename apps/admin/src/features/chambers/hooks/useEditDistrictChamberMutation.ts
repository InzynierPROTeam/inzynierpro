import { useMutation } from '@tanstack/react-query'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'

import { editDistrictChamber } from '../actions'

export const useEditDistrictChamberMutation = () => {
  const invalidate = useInvalidateChambers()

  return useMutation({ mutationFn: editDistrictChamber, onSuccess: invalidate })
}
