import { chamberUpdatesKeys } from '@inzpro/queries/modules/chamber-updates/keys'
import { useQueryClient } from '@tanstack/react-query'
import { useInvalidateChambers } from '~admin/features/chambers/hooks/useInvalidateChambers'
import { staffRouteApi } from '~admin/features/staff/utils'

import { useInvalidateWork } from './useInvalidateWork'

export const useInvalidateChamberUpdate = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const invalidateChambers = useInvalidateChambers()
  const invalidateWork = useInvalidateWork()

  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: chamberUpdatesKeys.account(session.user.id) }),
      invalidateChambers(),
      invalidateWork(),
    ])
}
