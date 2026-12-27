import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'

import { discardEdition } from '../actions'
import { useInvalidateSources, useInvalidateSourceReviews } from './useInvalidateSources'

export const useDiscardEditionMutation = (
  documentId: ReferenceDocumentId,
  onSettled: VoidFunction,
) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const navigate = useNavigate()
  const invalidate = useInvalidateSources()
  const invalidateWork = useInvalidateSourceReviews()

  return useMutation({
    mutationKey: ['discardEdition'],
    mutationFn: discardEdition,
    onSuccess: async (_, { params }) => {
      await navigate({ to: '/sources/$documentId', params: { documentId }, replace: true })

      for (const queryKey of [
        adminSourcesKeys.getEdition(session.user.id, { params }),
        adminSourcesKeys.getEditionSections(session.user.id, { params }),
        adminSourcesKeys.listRelocations(session.user.id, { params, query: {} }),
      ]) {
        client.removeQueries({ queryKey })
      }

      await Promise.all([invalidate(), invalidateWork()])
    },
    onError: () => invalidate(),
    onSettled,
  })
}
