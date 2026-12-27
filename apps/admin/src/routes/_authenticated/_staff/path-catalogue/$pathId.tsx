import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { PathPage } from '~admin/features/pathCatalogue/PathPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/path-catalogue/$pathId')({
  params: {
    parse: params => ({ pathId: Schema.decodeSync(QualificationPathId)(params.pathId) }),
  },
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.title']() }) }),
  staticData: { backLabel: m['pathCatalogue.title'] },
  component: PathPage,
})
