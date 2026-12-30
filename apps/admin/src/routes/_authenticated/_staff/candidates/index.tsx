import {
  listCandidateBatchesQueryOptions,
  listCandidatesQueryOptions,
} from '@inzpro/queries/modules/candidates/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { CandidatesPage } from '~admin/features/candidates/CandidatesPage'
import { queueRequest } from '~admin/features/candidates/utils'
import { CandidateSearch } from '~admin/features/candidates/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/candidates/')({
  validateSearch: Schema.toStandardSchemaV1(CandidateSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    const id = session.user.id
    void queryClient
      .query(listCandidateBatchesQueryOptions(apiHttpClient, id, { query: { page: deps.batches } }))
      .catch(constVoid)
    void queryClient
      .query(listCandidatesQueryOptions(apiHttpClient, id, queueRequest(deps)))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['candidates.title']() }) }),
  staticData: { backLabel: m['candidates.title'] },
  component: CandidatesPage,
})
