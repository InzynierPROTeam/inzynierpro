import { Uuid } from '@inzpro/domain/common/id'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { CandidateStatus, CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { getRouteApi } from '@tanstack/react-router'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

export const CandidateSearch = Schema.Struct({
  batchId: Schema.optional(Uuid),
  status: Schema.optional(CandidateStatus),
  kind: Schema.optional(CandidateKind),
  page: Schema.optional(PageNumber),
  batches: Schema.optional(PageNumber),
})

export const queueRequest = ({ batchId, status, kind, page }: typeof CandidateSearch.Type) => ({
  query: { batchId, status, kind, page },
})

export const queueRoute = getRouteApi('/_authenticated/_staff/candidates/')
export const detailRoute = getRouteApi('/_authenticated/_staff/candidates/$id')

export const saving = () => ({
  loading: { title: m['candidates.saving']() },
  success: { title: m['candidates.saved']() },
  error: { title: m['candidates.failed']() },
})
