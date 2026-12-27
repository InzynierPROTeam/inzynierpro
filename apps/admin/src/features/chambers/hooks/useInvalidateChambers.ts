import { adminChambersKeys } from '@inzpro/queries/modules/admin-chambers/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateChambers = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return () => client.invalidateQueries({ queryKey: adminChambersKeys.account(session.user.id) })
}
