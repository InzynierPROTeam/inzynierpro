import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { staffKeys } from '@inzpro/queries/modules/staff/keys'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'

import { changeMemberAccess } from '../actions'

export const useChangeMemberAccessMutation = (onChanged: VoidFunction) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const router = useRouter()

  const invalidateTeam = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: staffKeys.team(session.user.id) }),
      client.invalidateQueries({ queryKey: workKeys.all }),
    ])

  return useMutation({
    mutationFn: changeMemberAccess,
    mutationKey: ['changeTeamMemberAccess'],
    onSuccess: async (_, { params }) => {
      onChanged()

      if (params.userId === session.user.id) {
        await client.invalidateQueries({ queryKey: identityKeys.session() })
        await router.invalidate()
      }

      await invalidateTeam()
    },
    onError: invalidateTeam,
  })
}
