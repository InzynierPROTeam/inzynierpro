import { Uuid } from '@inzpro/domain/common/id'
import {
  newCandidate,
  reviewCandidate,
  rejectedCandidate,
} from '@inzpro/domain/modules/candidates/candidate'
import {
  CandidateKind,
  CandidateOrigin,
  CandidateStatus,
  RejectionReason,
} from '@inzpro/domain/modules/candidates/candidate'
import { maximumQuestionSearchLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { workSearchMaxLength } from '@inzpro/domain/modules/work-items/work-item'
import { Schema, Result } from 'effect'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import { DirectCandidate, candidateValidation, CandidateText } from './format.js'

export const CandidateParams = Schema.Struct({ id: Uuid })

export const BatchQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(workSearchMaxLength))),
  id: Schema.optional(Uuid),
})

export const CandidateQuery = Schema.Struct({
  ...OffsetPagination.fields,
  batchId: Schema.optional(Uuid),
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maximumQuestionSearchLength))),
  origin: Schema.optional(CandidateOrigin),
  kind: Schema.optional(CandidateKind),
  status: Schema.optional(CandidateStatus),
})

export const CandidateDecision = Schema.Union([
  Schema.Struct({ status: Schema.Literal(newCandidate) }),
  Schema.Struct({
    status: Schema.Literal(rejectedCandidate),
    reason: RejectionReason,
    note: Schema.optionalKey(CandidateText),
  }),
  Schema.Struct({ status: Schema.Literal(reviewCandidate), note: CandidateText }),
])

export const ManualCandidate = Schema.JsonObject.check(
  Schema.makeFilter(value =>
    Result.isSuccess(Schema.decodeUnknownResult(DirectCandidate, candidateValidation)(value)),
  ),
)
