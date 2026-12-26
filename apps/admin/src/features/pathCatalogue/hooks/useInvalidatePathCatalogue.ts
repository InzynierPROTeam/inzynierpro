import { adminPathCatalogueKeys } from '@inzpro/queries/modules/admin-path-catalogue/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidatePathCatalogue = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return () =>
    client.invalidateQueries({ queryKey: adminPathCatalogueKeys.account(session.user.id) })
}
