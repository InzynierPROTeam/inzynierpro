import { Uuid } from '@inzpro/domain/common/id'
import {
  getCandidateQueryOptions,
  listCandidateHistoryQueryOptions,
} from '@inzpro/queries/modules/candidates/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { CandidatePage } from '~admin/features/candidates/CandidatePage'
import { CandidateHistorySearch } from '~admin/features/candidates/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/candidates/$id')({
  params: { parse: params => ({ id: Schema.decodeSync(Uuid)(params.id) }) },
  validateSearch: Schema.toStandardSchemaV1(CandidateHistorySearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, params, deps }) => {
    void queryClient
      .query(
        listCandidateHistoryQueryOptions(apiHttpClient, session.user.id, { params, query: deps }),
      )
      .catch(constVoid)
    void queryClient
      .query(getCandidateQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['candidates.question']() }) }),
  component: CandidatePage,
})
