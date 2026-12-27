import { useMutation } from '@tanstack/react-query'

import { checkChamberContacts } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useCheckChamberContactsMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: checkChamberContacts, onSuccess: invalidate })
}
