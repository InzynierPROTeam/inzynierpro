import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewSpecializationPage } from '~admin/features/pathCatalogue/NewSpecializationPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/specializations/add')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.addSpecialization']() }) }),
  staticData: { backLabel: m['pathCatalogue.addSpecialization'] },
  component: NewSpecializationPage,
})
