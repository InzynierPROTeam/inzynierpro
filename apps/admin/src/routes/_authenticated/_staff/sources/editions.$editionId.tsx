import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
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
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/sources/editions/$editionId')({
  params: {
    parse: params => ({ editionId: Schema.decodeSync(DocumentEditionId)(params.editionId) }),
  },
  loader: ({ context: { queryClient, session }, params }) => {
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
