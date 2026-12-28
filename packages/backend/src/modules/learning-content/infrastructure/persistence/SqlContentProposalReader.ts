import type { Uuid } from '@inzpro/domain/common/id'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ContentProposalReader } from '../../application/ports/ContentProposalReader.js'
import { makeContentProposalReadStatements } from './ContentProposalReadStatements.js'

export const layer = Layer.effect(
  ContentProposalReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentProposalReadStatements(sql)

    return ContentProposalReader.of({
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
