import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateWork = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return () => client.invalidateQueries({ queryKey: workKeys.queue(session.user.id) })
}
