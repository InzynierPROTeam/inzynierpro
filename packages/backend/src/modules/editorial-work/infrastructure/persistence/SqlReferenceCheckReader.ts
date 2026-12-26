import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReferenceCheckReader } from '../../application/ports/ReferenceCheckReader.js'
import { makeReferenceCheckReadStatements } from './ReferenceCheckReadStatements.js'

export const layer = Layer.effect(
  ReferenceCheckReader,
  Effect.gen(function* () {
    const statements = makeReferenceCheckReadStatements(yield* SqlClient.SqlClient)

    return ReferenceCheckReader.of({
      essentialAddresses: Effect.fn('EditorialWork.SqlReferenceCheckReader.essentialAddresses')(
        (documentId, revisionId) =>
          statements.findEssentialAddresses({ documentId, revisionId }).pipe(
            Effect.map(rows => rows.map(row => row.address)),
            InfrastructureError.wrap('ReferenceCheckReader'),
          ),
      ),
      affected: Effect.fn('EditorialWork.SqlReferenceCheckReader.affected')(
        (documentId, addresses) =>
          statements
            .findAffected({ documentId, addresses })
            .pipe(InfrastructureError.wrap('ReferenceCheckReader')),
      ),
      exists: Effect.fn('EditorialWork.SqlReferenceCheckReader.exists')(
        ({ fromEditionId, toEditionId, questionKind, questionId, revisionId }) =>
          statements
            .findExistingCheck({ fromEditionId, toEditionId, questionKind, questionId, revisionId })
            .pipe(Effect.map(Option.isSome), InfrastructureError.wrap('ReferenceCheckReader')),
      ),
      isRevisionCurrent: Effect.fn('EditorialWork.SqlReferenceCheckReader.isRevisionCurrent')(
        ({ questionKind, questionId, revisionId }) =>
          statements
            .findCurrentRevision({ questionKind, questionId, revisionId })
            .pipe(Effect.map(Option.isSome), InfrastructureError.wrap('ReferenceCheckReader')),
      ),
      refersToEdition: Effect.fn('EditorialWork.SqlReferenceCheckReader.refersToEdition')(
        editionId =>
          statements
            .findEditionCheck(editionId)
            .pipe(Effect.map(Option.isSome), InfrastructureError.wrap('ReferenceCheckReader')),
      ),
      find: Effect.fn('EditorialWork.SqlReferenceCheckReader.find')(id =>
        statements.findCheck(id).pipe(InfrastructureError.wrap('ReferenceCheckReader')),
      ),
      decisions: Effect.fn('EditorialWork.SqlReferenceCheckReader.decisions')(
        ({ fromEditionId, toEditionId }) =>
          statements
            .findDecisions({ fromEditionId, toEditionId })
            .pipe(InfrastructureError.wrap('ReferenceCheckReader')),
      ),
      verification: Effect.fn('EditorialWork.SqlReferenceCheckReader.verification')(id =>
        statements
          .findVerification(id)
          .pipe(
            Effect.map(Option.map(row => row.reasoning)),
            InfrastructureError.wrap('ReferenceCheckReader'),
          ),
      ),
    })
  }),
)
