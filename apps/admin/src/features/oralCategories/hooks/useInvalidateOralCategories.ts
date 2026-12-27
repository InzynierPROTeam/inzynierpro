import { adminOralCategoriesKeys } from '@inzpro/queries/modules/admin-oral-categories/keys'
import { oralContentKeys } from '@inzpro/queries/modules/oral-content/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateOralCategories = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return async () => {
    await client.invalidateQueries({ queryKey: oralContentKeys.account(session.user.id) })
    await client.invalidateQueries({ queryKey: adminOralCategoriesKeys.account(session.user.id) })
  }
}
