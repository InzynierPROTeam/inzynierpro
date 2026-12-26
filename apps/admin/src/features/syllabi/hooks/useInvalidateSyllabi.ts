import { adminSyllabiKeys } from '@inzpro/queries/modules/admin-syllabi/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateSyllabi = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return () => client.invalidateQueries({ queryKey: adminSyllabiKeys.account(session.user.id) })
}
