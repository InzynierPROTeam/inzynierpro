import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { useMutation } from '@tanstack/react-query'

import { publishEdition } from '../actions'
import { publishManualEditionKey } from '../utils'
import { useInvalidateSources } from './useInvalidateSources'

export const usePublishEditionMutation = (editionId: DocumentEditionId) => {
  const invalidate = useInvalidateSources()

  return useMutation({
    mutationFn: publishEdition,
    mutationKey: publishManualEditionKey(editionId),
    onSuccess: invalidate,
  })
}
