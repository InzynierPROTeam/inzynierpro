import { useMutation } from '@tanstack/react-query'

import { createWebsite } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useCreateWebsiteMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: createWebsite, onSuccess: invalidate })
}
