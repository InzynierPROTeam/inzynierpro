import { useMutation } from '@tanstack/react-query'

import { editOffice } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useEditOfficeMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: editOffice, onSuccess: invalidate })
}
