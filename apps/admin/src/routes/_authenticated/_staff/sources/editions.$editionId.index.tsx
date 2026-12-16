import { listRelocationsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import {
  getEditionQueryOptions,
  getEditionSectionsQueryOptions,
  getDocumentQueryOptions,
} from '@inzpro/queries/modules/admin-sources/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { EditionPage } from '~admin/features/sources/EditionPage'
import { sourcePage } from '~admin/features/sources/utils'
import { SourceSearch } from '~admin/features/sources/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/sources/editions/$editionId/')({
  validateSearch: Schema.toStandardSchemaV1(SourceSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, params, deps }) => {
    void queryClient
      .query(
        listRelocationsQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: sourcePage(deps),
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(getEditionQueryOptions(apiHttpClient, session.user.id, { params }))
      .then(edition =>
        queryClient.query(
          getDocumentQueryOptions(apiHttpClient, session.user.id, {
            params: { documentId: edition.documentId },
          }),
        ),
      )
      .catch(constVoid)
    void queryClient
      .query(getEditionSectionsQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['sources.edition']() }) }),
  staticData: { backLabel: m['sources.edition'] },
  component: EditionPage,
})
