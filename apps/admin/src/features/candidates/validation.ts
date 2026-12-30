import { Uuid } from '@inzpro/domain/common/id'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { CandidateStatus, CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'

export const CandidateSearch = Schema.Struct({
  batchId: Schema.optional(Uuid),
  status: Schema.optional(CandidateStatus),
  kind: Schema.optional(CandidateKind),
  page: Schema.optional(PageNumber),
  batches: Schema.optional(PageNumber),
})

export const CandidateHistorySearch = Schema.Struct({ page: Schema.optional(PageNumber) })
