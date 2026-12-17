import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { toWorkError } from '../application/errors.js'
import { ReferenceCheckReader } from '../application/reference-check.reader.js'
import { makeReferenceCheckStatements } from './reference-check.statements.postgres.js'

export const layer = Layer.effect(
  ReferenceCheckReader,
  Effect.gen(function* () {
    const statements = makeReferenceCheckStatements(yield* SqlClient.SqlClient)

    return ReferenceCheckReader.of({
      essentialAddresses: Effect.fn('ReferenceCheckReader.essentialAddresses')(
        (documentId, revisionId) =>
          statements.findEssentialAddresses({ documentId, revisionId }).pipe(
            Effect.map(rows => rows.map(row => row.address)),
            toWorkError,
          ),
      ),
      affected: Effect.fn('ReferenceCheckReader.affected')((documentId, addresses) =>
        statements.findAffected({ documentId, addresses }).pipe(toWorkError),
      ),
      exists: Effect.fn('ReferenceCheckReader.exists')(
        ({ fromEditionId, toEditionId, questionKind, questionId, revisionId }) =>
          statements
            .findExistingCheck({ fromEditionId, toEditionId, questionKind, questionId, revisionId })
            .pipe(Effect.map(Option.isSome), toWorkError),
      ),
      isQuestionRevisionCurrent: Effect.fn('ReferenceCheckReader.isQuestionRevisionCurrent')(
        ({ questionKind, questionId, revisionId }) =>
          statements
            .findCurrentRevision({ questionKind, questionId, revisionId })
            .pipe(Effect.map(Option.isSome), toWorkError),
      ),
      find: Effect.fn('ReferenceCheckReader.find')(id =>
        statements.findCheck(id).pipe(toWorkError),
      ),
      decisions: Effect.fn('ReferenceCheckReader.decisions')(({ fromEditionId, toEditionId }) =>
        statements.findDecisions({ fromEditionId, toEditionId }).pipe(toWorkError),
      ),
      verification: Effect.fn('ReferenceCheckReader.verification')(id =>
        statements
          .findVerification(id)
          .pipe(Effect.map(Option.map(row => row.reasoning)), toWorkError),
      ),
    })
  }),
)
