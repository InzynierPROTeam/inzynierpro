import { Uuid } from '@inzpro/domain/common/id'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { CandidateStatus, CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'
import { PageSearch } from '~admin/utils/table-search'

export const CandidateSearch = Schema.Struct({
  search: Schema.optional(Schema.String),
  batchId: Schema.optional(Uuid),
  status: Schema.optional(CandidateStatus),
  kind: Schema.optional(CandidateKind),
  ...PageSearch.fields,
  hidden: Schema.optional(Schema.String),
})

export const CandidateHistorySearch = Schema.Struct({ page: Schema.optional(PageNumber) })
