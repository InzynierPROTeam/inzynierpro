import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ScopePage } from '~admin/features/pathCatalogue/ScopePage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/qualification-scopes/$scopeId')({
  params: {
    parse: params => ({ scopeId: Schema.decodeSync(QualificationScopeId)(params.scopeId) }),
  },
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.scopes']() }) }),
  staticData: { backLabel: m['pathCatalogue.scopes'] },
  component: ScopePage,
})
