import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { KindPage } from '~admin/features/pathCatalogue/KindPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/qualification-kinds/$kindId')({
  params: {
    parse: params => ({ kindId: Schema.decodeSync(QualificationKindId)(params.kindId) }),
  },
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.kinds']() }) }),
  staticData: { backLabel: m['pathCatalogue.kinds'] },
  component: KindPage,
})
