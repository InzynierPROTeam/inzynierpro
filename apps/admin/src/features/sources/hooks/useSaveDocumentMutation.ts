import type { SourceDocumentPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import { useMutation } from '@tanstack/react-query'

import { useInvalidateSources } from './useInvalidateSources'

type DocumentValues = Omit<typeof SourceDocumentPayload.Type, 'description' | 'eliIdentifier'> & {
  description: string
  eliIdentifier: string
}

export const useSaveDocumentMutation = (
  save: (payload: typeof SourceDocumentPayload.Type) => Promise<void>,
) => {
  const invalidate = useInvalidateSources()

  return useMutation({
    mutationFn: (value: DocumentValues) =>
      save({
        ...value,
        description: value.description.trim() || null,
        eliIdentifier: value.eliIdentifier.trim() || null,
      }),
    onSuccess: invalidate,
  })
}
