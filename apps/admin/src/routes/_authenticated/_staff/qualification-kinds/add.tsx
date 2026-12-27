import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewKindPage } from '~admin/features/pathCatalogue/NewKindPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/qualification-kinds/add')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.addKind']() }) }),
  staticData: { backLabel: m['pathCatalogue.addKind'] },
  component: NewKindPage,
})
