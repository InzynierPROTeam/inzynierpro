import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { KindsPage } from '~admin/features/pathCatalogue/KindsPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { PageSearch } from '~admin/utils/table-search'

export const Route = createFileRoute('/_authenticated/_staff/qualification-kinds/')({
  validateSearch: Schema.toStandardSchemaV1(PageSearch),
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.kinds']() }) }),
  staticData: { backLabel: m['pathCatalogue.kinds'] },
  component: KindsPage,
})
