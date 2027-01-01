import type { Uuid } from '@inzpro/domain/common/id'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ContentProposalReader } from '../../application/ports/ContentProposalReader.js'
import { makeContentProposalReadStatements } from './ContentProposalReadStatements.js'
import { makeQueueReadStatements } from './QueueReadStatements.js'

export const layer = Layer.effect(
  ContentProposalReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentProposalReadStatements(sql)

    const writtenProgress = makeQueueReadStatements(sql, true).progress
    const oralProgress = makeQueueReadStatements(sql, false).progress

    return ContentProposalReader.of({
      progress: Effect.fn('LearningContent.SqlContentProposalReader.progress')(function* (input) {
        const [written, oral] = yield* Effect.all([writtenProgress(input), oralProgress(input)], {
          concurrency: 'unbounded',
        })

        return {
          verification: written.verification + oral.verification,
          corrections: written.corrections + oral.corrections,
          images: written.images + oral.images,
          published: written.published + oral.published,
          verified: written.verified + oral.verified,
        }
      }, InfrastructureError.wrap('ContentProposalReader')),

      find: Effect.fn('LearningContent.SqlContentProposalReader.find')(function* (
        revisionId: Uuid,
      ) {
        const found = yield* statements.findProposal(revisionId)

        if (Option.isNone(found)) {
          return Option.none()
        }

        const { id, basisRevisionId, currentBasisRevisionId, ...proposal } = found.value

        return Option.some({
          ...proposal,
          revisionId,
          basis: Option.all({
            readRevisionId: Option.fromNullOr(basisRevisionId),
            currentRevisionId: Option.fromNullOr(currentBasisRevisionId),
          }),
          sources: yield* statements.findSources(id),
        })
      }, InfrastructureError.wrap('ContentProposalReader')),
    })
  }),
)
