import { adminProcessKeys } from '@inzpro/queries/modules/admin-process/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateProcess = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return () => client.invalidateQueries({ queryKey: adminProcessKeys.account(session.user.id) })
}
