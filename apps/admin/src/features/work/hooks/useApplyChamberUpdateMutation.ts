import { useMutation } from '@tanstack/react-query'

import { applyChamberUpdate } from '../actions'
import { useInvalidateChamberUpdate } from './useInvalidateChamberUpdate'

export const useApplyChamberUpdateMutation = () =>
  useMutation({
    mutationKey: ['applyChamberUpdate'],
    mutationFn: applyChamberUpdate,
    onSettled: useInvalidateChamberUpdate(),
  })
