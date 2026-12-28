import { useMutation } from '@tanstack/react-query'

import { rejectChamberUpdate } from '../actions'
import { useInvalidateChamberUpdate } from './useInvalidateChamberUpdate'

export const useRejectChamberUpdateMutation = () =>
  useMutation({
    mutationKey: ['rejectChamberUpdate'],
    mutationFn: rejectChamberUpdate,
    onSettled: useInvalidateChamberUpdate(),
  })
