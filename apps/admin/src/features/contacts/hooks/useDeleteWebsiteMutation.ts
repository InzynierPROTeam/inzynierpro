import { useMutation } from '@tanstack/react-query'

import { deleteWebsite } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useDeleteWebsiteMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: deleteWebsite, onSuccess: invalidate })
}
