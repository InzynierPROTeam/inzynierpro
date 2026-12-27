import { connectedAppKeys } from '@inzpro/queries/modules/connected-apps/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

import { disconnectConnectedApp } from '../actions'

export const useDisconnectAppMutation = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return useMutation({
    mutationFn: disconnectConnectedApp,
    mutationKey: ['disconnectApp'],
    onSettled: () =>
      client.invalidateQueries({ queryKey: connectedAppKeys.account(session.user.id) }),
  })
}
