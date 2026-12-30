import { runApi } from '@inzpro/api-client/lib/run-api'
import { approveCategoryReview } from '@inzpro/api-client/modules/candidates'
import type { CategoryReviewPayload } from '@inzpro/api-contracts/modules/oral-categories/requests'
import type { Uuid } from '@inzpro/domain/common/id'
import { candidateKeys } from '@inzpro/queries/modules/candidates/keys'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { useInvalidateOralCategories } from './useInvalidateOralCategories'

export const useApproveCategoryReviewMutation = (id: Uuid) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const invalidateCategories = useInvalidateOralCategories()

  return useMutation({
    mutationFn: (payload: CategoryReviewPayload) =>
      runApi(approveCategoryReview({ params: { id }, payload }), apiHttpClient),
    onSuccess: async () => {
      await Promise.all([
        invalidateCategories(),
        client.invalidateQueries({ queryKey: candidateKeys.account(session.user.id) }),
        client.invalidateQueries({ queryKey: workKeys.queue(session.user.id) }),
      ])
    },
  })
}
