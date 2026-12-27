import { useMutation } from '@tanstack/react-query'

import { setPathPublication } from '../actions'
import { useInvalidatePathCatalogue } from './useInvalidatePathCatalogue'

export const useSetPathPublicationMutation = () => {
  const invalidate = useInvalidatePathCatalogue()

  return useMutation({ mutationFn: setPathPublication, onSuccess: invalidate })
}
