import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import { writtenCandidate } from '@inzpro/domain/modules/candidates/candidate'
import { publicationBatchesQueryOptions } from '@inzpro/queries/modules/publication-batches/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { PublicationBatchesPage } from '~admin/features/publicationBatches/PublicationBatchesPage'
import {
  batchRequest,
  oralOptions,
  sampleSize,
  writtenOptions,
} from '~admin/features/publicationBatches/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { PageSearch } from '~admin/utils/table-search'

export const Route = createFileRoute('/_authenticated/_staff/publication-batches')({
  validateSearch: Schema.toStandardSchemaV1(Schema.Struct({ page: PageSearch.fields.page })),
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentPublishPermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { session, queryClient }, deps }) => {
    const userId = session.user.id
    void queryClient
      .query(publicationBatchesQueryOptions(apiHttpClient, userId, batchRequest(deps.page)))
      .then(({ data }) => {
        for (const batch of data) {
          for (const draft of batch.drafts.slice(0, sampleSize)) {
            for (const id of [draft.revisionId, draft.previousId]) {
              if (!id) {
                continue
              }

              if (batch.kind === writtenCandidate) {
                void queryClient
                  .query(writtenOptions(userId, draft.questionId, id))
                  .catch(constVoid)
              } else {
                void queryClient.query(oralOptions(userId, draft.questionId, id)).catch(constVoid)
              }
            }
          }
        }
      })
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['publicationBatches.title']() }) }),
  staticData: { backLabel: m['publicationBatches.title'] },
  component: PublicationBatchesPage,
})
