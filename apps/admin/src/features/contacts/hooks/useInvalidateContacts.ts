import { adminContactsKeys } from '@inzpro/queries/modules/admin-contacts/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateContacts = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return () => client.invalidateQueries({ queryKey: adminContactsKeys.account(session.user.id) })
}
