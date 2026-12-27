import { ChamberUpdate as ChamberUpdateResponse } from '@inzpro/api-contracts/modules/chamber-updates/requests'
import type { ChamberUpdateProposal as ChamberUpdateProposalResponse } from '@inzpro/api-contracts/modules/chamber-updates/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { type DateTime, Option, Schema } from 'effect'
import { ChamberUpdate } from '~backend/modules/qualifications/public.js'

type ViewedProposal = {
  readonly recordName: Option.Option<string>
  readonly authorName: Option.Option<string>
  readonly createdAt: DateTime.Utc
  readonly change: ChamberUpdate
  readonly before: Option.Option<ChamberUpdate>
  readonly isOutdated: boolean
}

const toChange = (update: ChamberUpdate) =>
  Schema.decodeUnknownSync(ChamberUpdateResponse)(Schema.encodeSync(ChamberUpdate)(update))

export const toProposal = (proposal: ViewedProposal): ChamberUpdateProposalResponse => ({
  recordName: Option.getOrNull(proposal.recordName),
  authorName: Option.getOrNull(proposal.authorName),
  createdAt: dateTimeUtcToUtcIsoDateTime(proposal.createdAt),
  change: toChange(proposal.change),
  before: Option.getOrNull(Option.map(proposal.before, toChange)),
  isOutdated: proposal.isOutdated,
})
