import { useMutation } from '@tanstack/react-query'

import { checkOffice } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useCheckOfficeMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: checkOffice, onSuccess: invalidate })
}
