import { Uuid } from '@inzpro/domain/common/id'
import {
  CandidateKind,
  CandidateOrigin,
  CandidateStatus,
  RejectionReason,
} from '@inzpro/domain/modules/candidates/candidate'
import { Schema, Result } from 'effect'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import { DirectCandidate, candidateValidation, CandidateText } from './format.js'

export const CandidateParams = Schema.Struct({ id: Uuid })

export const CandidateQuery = Schema.Struct({
  ...OffsetPagination.fields,
  batchId: Schema.optional(Uuid),
  origin: Schema.optional(CandidateOrigin),
  kind: Schema.optional(CandidateKind),
  status: Schema.optional(CandidateStatus),
})

export const CandidateDecision = Schema.Union([
  Schema.Struct({ status: Schema.Literal('new') }),
  Schema.Struct({
    status: Schema.Literal('rejected'),
    reason: RejectionReason,
    note: Schema.optionalKey(CandidateText),
  }),
  Schema.Struct({ status: Schema.Literal('needs_review'), note: CandidateText }),
])

export const ManualCandidate = Schema.JsonObject.check(
  Schema.makeFilter(value =>
    Result.isSuccess(Schema.decodeUnknownResult(DirectCandidate, candidateValidation)(value)),
  ),
)
