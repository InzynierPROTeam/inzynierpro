import { useMutation } from '@tanstack/react-query'

import { checkWebsite } from '../actions'
import { useInvalidateContacts } from './useInvalidateContacts'

export const useCheckWebsiteMutation = () => {
  const invalidate = useInvalidateContacts()

  return useMutation({ mutationFn: checkWebsite, onSuccess: invalidate })
}
