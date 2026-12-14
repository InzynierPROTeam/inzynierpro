import type { Uuid } from '@inzpro/domain/common/id'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { useNavigate } from '@tanstack/react-router'

import { useInvalidateWork } from './useInvalidateWork'

export const useOfferWorkClosure = () => {
  const invalidateWork = useInvalidateWork()
  const navigate = useNavigate()

  return async (id: WorkItemId, closeRevision: Uuid) => {
    await invalidateWork()
    await navigate({ to: '/work/$id', params: { id }, search: { closeRevision } })
  }
}
