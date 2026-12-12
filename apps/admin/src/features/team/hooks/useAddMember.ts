import { staffKeys } from '@inzpro/queries/modules/staff/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

import { addMember } from '../actions'

export const useAddMember = (onAdded: VoidFunction) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return useMutation({
    mutationFn: addMember,
    mutationKey: ['addTeamMember'],
    onSuccess: async () => {
      onAdded()
      await client.invalidateQueries({ queryKey: staffKeys.team(session.user.id) })
    },
  })
}
