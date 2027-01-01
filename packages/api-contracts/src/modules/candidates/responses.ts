import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import {
  CandidateKind,
  CandidateOrigin,
  CandidateStatus,
} from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const CandidateReceipt = Schema.Struct({ id: Uuid, batchId: Uuid, status: CandidateStatus })

const Summary = Schema.Struct({
  ...CandidateReceipt.fields,
  kind: CandidateKind,
  snippet: Schema.optional(Schema.String),
  approximate: Schema.optional(Schema.Boolean),
  question: Schema.String,
  origin: CandidateOrigin,
  label: Schema.String,
})

export const CandidatesPage = OffsetPaginatedResponse(Summary)

export const BatchesPage = OffsetPaginatedResponse(
  Schema.Struct({ id: Uuid, label: Schema.String, origin: CandidateOrigin, count: Schema.Int }),
)

export type BatchesPage = typeof BatchesPage.Type

export const CandidateContext = Schema.Struct({
  claimedBy: Schema.NullOr(Uuid),
  claimExpiresAt: Schema.NullOr(UtcIsoDateTime),
  ...Summary.fields,
  metadata: Schema.JsonObject,
  images: Schema.Array(Schema.Struct({ assetId: Uuid, url: Schema.String })),
  links: Schema.Array(
    Schema.Struct({ questionId: Schema.NullOr(Uuid), targetId: Uuid, targetType: Schema.String }),
  ),
})

export const CandidateDetail = Schema.NullOr(CandidateContext)

export const CandidateHistoryPage = OffsetPaginatedResponse(
  Schema.Struct({
    id: Uuid,
    status: CandidateStatus,
    reason: Schema.NullOr(Schema.String),
    note: Schema.NullOr(Schema.String),
    actorId: Schema.NullOr(Uuid),
    createdAt: UtcIsoDateTime,
  }),
)
