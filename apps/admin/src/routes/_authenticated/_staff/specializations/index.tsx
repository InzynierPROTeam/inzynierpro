import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { SpecializationsPage } from '~admin/features/pathCatalogue/SpecializationsPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { PageSearch } from '~admin/utils/table-search'

export const Route = createFileRoute('/_authenticated/_staff/specializations/')({
  validateSearch: Schema.toStandardSchemaV1(PageSearch),
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.specializations']() }) }),
  staticData: { backLabel: m['pathCatalogue.specializations'] },
  component: SpecializationsPage,
})
