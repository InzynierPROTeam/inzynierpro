import { staffKeys } from '@inzpro/queries/modules/staff/keys'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

import { addMember } from '../actions'

export const useAddMemberMutation = (onAdded: VoidFunction) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  const invalidateTeam = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: staffKeys.team(session.user.id) }),
      client.invalidateQueries({ queryKey: workKeys.all }),
    ])

  return useMutation({
    mutationFn: addMember,
    mutationKey: ['addTeamMember'],
    onSuccess: async () => {
      onAdded()
      await invalidateTeam()
    },
    onError: invalidateTeam,
  })
}
