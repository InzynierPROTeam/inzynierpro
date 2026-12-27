import { useMutation } from '@tanstack/react-query'

import { deleteOffice } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useDeleteOfficeMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: deleteOffice, onSuccess: invalidate })
}
