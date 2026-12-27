import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { staffKeys } from '@inzpro/queries/modules/staff/keys'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'

import { removeMember } from '../actions'

export const useRemoveMemberMutation = (onRemoved: VoidFunction) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const router = useRouter()

  const invalidateTeam = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: staffKeys.team(session.user.id) }),
      client.invalidateQueries({ queryKey: workKeys.all }),
    ])

  return useMutation({
    mutationFn: removeMember,
    mutationKey: ['removeTeamMember'],
    onSuccess: async (_, { params }) => {
      onRemoved()

      if (params.userId === session.user.id) {
        await client.invalidateQueries({ queryKey: identityKeys.session() })
        await router.invalidate()
      }

      await invalidateTeam()
    },
    onError: invalidateTeam,
  })
}
