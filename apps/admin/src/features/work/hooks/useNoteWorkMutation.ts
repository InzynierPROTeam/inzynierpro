import { useMutation } from '@tanstack/react-query'

import { noteWork } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useNoteWorkMutation = () => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['noteWork'],
    mutationFn: noteWork,
    onSettled: invalidateWork,
  })
}
