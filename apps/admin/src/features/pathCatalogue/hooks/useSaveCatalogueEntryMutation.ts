import { useMutation } from '@tanstack/react-query'

import { useInvalidatePathCatalogue } from './useInvalidatePathCatalogue'

export const useSaveCatalogueEntryMutation = <Entry>(save: (entry: Entry) => Promise<void>) => {
  const invalidate = useInvalidatePathCatalogue()

  return useMutation({ mutationFn: save, onSuccess: invalidate })
}
