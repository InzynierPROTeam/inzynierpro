import { listDocumentsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { DocumentsPage } from '~admin/features/sources/DocumentsPage'
import { sourcePage } from '~admin/features/sources/utils'
import { SourceSearch } from '~admin/features/sources/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/sources/')({
  validateSearch: Schema.toStandardSchemaV1(SourceSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(listDocumentsQueryOptions(apiHttpClient, session.user.id, { query: sourcePage(deps) }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['sources.title']() }) }),
  staticData: { backLabel: m['sources.title'] },
  component: DocumentsPage,
})
