import { useMutation } from '@tanstack/react-query'

import { editWebsite } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useEditWebsiteMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: editWebsite, onSuccess: invalidate })
}
