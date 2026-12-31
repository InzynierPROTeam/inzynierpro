import { ContentProposal } from '@inzpro/api-contracts/modules/content-proposals/responses'
import { DateTime, type Effect, Option, Schema } from 'effect'

import type * as GetContentProposalQuery from '../application/GetContentProposalQuery.js'

type Described = Option.Option.Value<
  Effect.Success<ReturnType<typeof GetContentProposalQuery.execute>>
>

const isoOrNull = (value: Option.Option<DateTime.Utc>) =>
  Option.getOrNull(Option.map(value, DateTime.formatIso))

export const toResponse = (proposal: Described) =>
  Schema.decodeSync(ContentProposal)({
    candidateIds: proposal.candidateIds,
    revisionId: proposal.revisionId,
    authorName: Option.getOrNull(proposal.authorName),
    createdAt: DateTime.formatIso(proposal.createdAt),
    guidelinesVersions: proposal.guidelinesVersions,
    workItemId: proposal.itemId,
    awaitsCompatibilityCheck: proposal.flagged && Option.isNone(proposal.clearedAt),
    clearedAt: isoOrNull(proposal.clearedAt),
    clearedByName: Option.getOrNull(proposal.clearedByName),
    sources: proposal.sources.map(({ change, ...source }) => ({
      ...source,
      change: Option.getOrNull(change),
    })),
    questionChange: Option.getOrNull(proposal.basisChange),
  })
