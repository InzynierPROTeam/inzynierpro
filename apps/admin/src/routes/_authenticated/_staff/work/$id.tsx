import { Uuid } from '@inzpro/domain/common/id'
import { PageNumber } from '@inzpro/domain/common/pagination'
import {
  WorkItemId,
  workKindChamberDataCheck,
  workKindChamberUpdateProposal,
  workKindEditionReview,
  workKindReferenceCheck,
  workKindSyllabusReview,
  workStatusDismissed,
} from '@inzpro/domain/modules/work-items/work-item'
import { chamberUpdateProposalQueryOptions } from '@inzpro/queries/modules/chamber-updates/queries'
import {
  getWorkItemQueryOptions,
  getReferenceCheckQueryOptions,
  getChamberDataCheckQueryOptions,
  getEditionReviewQueryOptions,
  getSyllabusReviewQueryOptions,
  listEditionReviewChangesQueryOptions,
  listWorkSourcesQueryOptions,
  listWorkTargetsQueryOptions,
  listWorkRedactionsQueryOptions,
  listWorkHistoryQueryOptions,
} from '@inzpro/queries/modules/work-items/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { DetailsPage } from '~admin/features/work/DetailsPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/work/$id')({
  params: { parse: params => ({ id: Schema.decodeSync(WorkItemId)(params.id) }) },
  validateSearch: Schema.toStandardSchemaV1(
    Schema.Struct({
      closeRevision: Schema.optional(Uuid),
      sourcePage: Schema.optional(PageNumber),
      targetId: Schema.optional(Uuid),
      targetPage: Schema.optional(PageNumber),
      redactionPage: Schema.optional(PageNumber),
      historyPage: Schema.optional(PageNumber),
      reviewPage: Schema.optional(PageNumber),
    }),
  ),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, params, deps }) => {
    void queryClient
      .query(getWorkItemQueryOptions(apiHttpClient, session.user.id, { params }))
      .then(item => {
        if (item.kind === workKindEditionReview && item.status !== workStatusDismissed) {
          void queryClient
            .query(getEditionReviewQueryOptions(apiHttpClient, session.user.id, { params }))
            .then(review => {
              if (review.changedCount !== null) {
                return queryClient.query(
                  listEditionReviewChangesQueryOptions(apiHttpClient, session.user.id, {
                    params,
                    query: { page: deps.reviewPage },
                  }),
                )
              }
            })
            .catch(constVoid)
        }

        if (item.kind === workKindSyllabusReview) {
          void queryClient
            .query(getSyllabusReviewQueryOptions(apiHttpClient, session.user.id, { params }))
            .catch(constVoid)
        }

        if (item.kind === workKindChamberDataCheck) {
          void queryClient
            .query(getChamberDataCheckQueryOptions(apiHttpClient, session.user.id, { params }))
            .catch(constVoid)
        }

        if (item.kind === workKindChamberUpdateProposal) {
          void queryClient
            .query(
              chamberUpdateProposalQueryOptions(apiHttpClient, session.user.id, {
                params: { itemId: params.id },
              }),
            )
            .catch(constVoid)
        }

        if (item.kind === workKindReferenceCheck) {
          void queryClient
            .query(getReferenceCheckQueryOptions(apiHttpClient, session.user.id, { params }))
            .catch(constVoid)
        }
      })
      .catch(constVoid)
    void queryClient
      .query(
        listWorkSourcesQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: { page: deps.sourcePage },
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(
        listWorkTargetsQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: { page: deps.targetPage, targetId: deps.targetId },
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(
        listWorkRedactionsQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: { page: deps.redactionPage },
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(
        listWorkHistoryQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: { page: deps.historyPage },
        }),
      )
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['work.details']() }) }),
  component: DetailsPage,
})
