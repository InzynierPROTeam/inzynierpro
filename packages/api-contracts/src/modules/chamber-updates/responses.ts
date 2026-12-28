import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Schema } from 'effect'

import { ChamberUpdate } from './requests.js'

export const ChamberUpdateProposal = Schema.Struct({
  recordName: Schema.NullOr(Schema.String),
  authorName: Schema.NullOr(Schema.String),
  createdAt: UtcIsoDateTime,
  change: ChamberUpdate,
  before: Schema.NullOr(ChamberUpdate),
  isOutdated: Schema.Boolean,
})

export type ChamberUpdateProposal = typeof ChamberUpdateProposal.Type
