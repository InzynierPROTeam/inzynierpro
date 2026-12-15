import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  listEditionsQueryOptions,
  getDocumentQueryOptions,
} from '@inzpro/queries/modules/admin-sources/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { DocumentPage } from '~admin/features/sources/DocumentPage'
import { sourcePage } from '~admin/features/sources/utils'
import { SourceSearch } from '~admin/features/sources/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/sources/$documentId')({
  params: {
    parse: params => ({ documentId: Schema.decodeSync(ReferenceDocumentId)(params.documentId) }),
  },
  validateSearch: Schema.toStandardSchemaV1(SourceSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, params, deps }) => {
    void queryClient
      .query(
        listEditionsQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: sourcePage(deps),
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(getDocumentQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['sources.title']() }) }),
  staticData: { backLabel: m['sources.title'] },
  component: DocumentPage,
})
