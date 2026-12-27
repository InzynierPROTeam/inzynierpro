import { runApi } from '@inzpro/api-client/lib/run-api'
import { confirmSyllabusReview } from '@inzpro/api-client/modules/work-items'
import { useMutation } from '@tanstack/react-query'
import { useInvalidateSources } from '~admin/features/sources/hooks/useInvalidateSources'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'
import { useInvalidateWork } from './useInvalidateWork'

export const useConfirmSyllabusReviewMutation = () => {
  const params = detailRoute.useParams()
  const invalidateSources = useInvalidateSources()
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationFn: () => runApi(confirmSyllabusReview({ params }), apiHttpClient),
    onSettled: () => Promise.all([invalidateSources(), invalidateWork()]),
  })
}
