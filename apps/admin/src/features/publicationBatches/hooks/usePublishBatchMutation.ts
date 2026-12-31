import { publicationBatchKeys } from '@inzpro/queries/modules/publication-batches/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'
import { useInvalidateWork } from '~admin/features/work/hooks/useInvalidateWork'

import { publishSelection } from '../actions'

export const usePublishBatchMutation = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['publishBatch'],
    mutationFn: publishSelection,
    onSettled: async () => {
      await Promise.all([
        invalidateWork(),
        client.invalidateQueries({ queryKey: publicationBatchKeys.account(session.user.id) }),
      ])
    },
  })
}
