import { useMutation } from '@tanstack/react-query'

import { useInvalidatePathCatalogue } from './useInvalidatePathCatalogue'

export const useCreateCatalogueEntryMutation = <Entry, Created>({
  create,
  onCreated,
}: {
  create: (entry: Entry) => Promise<Created>
  onCreated: () => Promise<void>
}) => {
  const invalidate = useInvalidatePathCatalogue()

  return useMutation({
    mutationFn: create,
    onSuccess: async () => {
      await invalidate()
      await onCreated()
    },
  })
}
