import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import { contentCatalogueKeys } from '@inzpro/queries/modules/content-catalogue/keys'
import { oralContentKeys } from '@inzpro/queries/modules/oral-content/keys'
import { writtenContentKeys } from '@inzpro/queries/modules/written-content/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateSources = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: oralContentKeys.account(session.user.id) }),
      client.invalidateQueries({ queryKey: writtenContentKeys.account(session.user.id) }),
      client.invalidateQueries({ queryKey: adminSourcesKeys.account(session.user.id) }),
      client.invalidateQueries({ queryKey: contentCatalogueKeys.documents(session.user.id) }),
    ])
}
