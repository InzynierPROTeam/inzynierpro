import { candidateKeys } from '@inzpro/queries/modules/candidates/keys'
import { oralContentKeys } from '@inzpro/queries/modules/oral-content/keys'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { writtenContentKeys } from '@inzpro/queries/modules/written-content/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateWork = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: candidateKeys.account(session.user.id) }),
      client.invalidateQueries({ queryKey: workKeys.queue(session.user.id) }),
      client.invalidateQueries({ queryKey: writtenContentKeys.account(session.user.id) }),
      client.invalidateQueries({ queryKey: oralContentKeys.account(session.user.id) }),
    ])
}
