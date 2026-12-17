import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { toWorkError } from '../application/errors.js'
import { ReferenceCheckRepository } from '../application/reference-check.repository.js'
import { makeReferenceCheckStatements } from './reference-check.statements.postgres.js'

export const layer = Layer.effect(
  ReferenceCheckRepository,
  Effect.gen(function* () {
    const statements = makeReferenceCheckStatements(yield* SqlClient.SqlClient)

    return ReferenceCheckRepository.of({
      updateFragments: Effect.fn('ReferenceCheckRepository.updateFragments')(
        ({ itemId, fragments }) =>
          statements.updateFragments({ itemId, fragments }).pipe(toWorkError),
      ),
      add: Effect.fn('ReferenceCheckRepository.add')(check =>
        statements.addCheck(check).pipe(toWorkError),
      ),
      lockActive: Effect.fn('ReferenceCheckRepository.lockActive')(
        ({ fromEditionId, toEditionId }, statuses) =>
          statements.lockActiveChecks({ fromEditionId, toEditionId, statuses }).pipe(toWorkError),
      ),
      addDecision: Effect.fn('ReferenceCheckRepository.addDecision')(
        ({ fromEditionId, toEditionId, itemId }, fragment, author, reasoning) =>
          statements
            .addDecision({
              itemId,
              fromEditionId,
              toEditionId,
              beforeAddress: fragment.beforeAddress,
              afterAddress: fragment.afterAddress,
              authorId: Option.some(author),
              reasoning,
            })
            .pipe(toWorkError),
      ),
      addVerification: Effect.fn('ReferenceCheckRepository.addVerification')(
        (itemId, author, reasoning) =>
          statements
            .addVerification({ itemId, authorId: Option.some(author), reasoning })
            .pipe(toWorkError),
      ),
    })
  }),
)
