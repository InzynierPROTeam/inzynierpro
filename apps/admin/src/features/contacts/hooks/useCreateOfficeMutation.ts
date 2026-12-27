import { useMutation } from '@tanstack/react-query'

import { createOffice } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useCreateOfficeMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: createOffice, onSuccess: invalidate })
}
