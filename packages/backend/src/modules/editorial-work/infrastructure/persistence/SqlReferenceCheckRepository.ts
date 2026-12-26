import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReferenceCheckRepository } from '../../application/ports/ReferenceCheckRepository.js'
import { makeReferenceCheckWriteStatements } from './ReferenceCheckWriteStatements.js'

export const layer = Layer.effect(
  ReferenceCheckRepository,
  Effect.gen(function* () {
    const statements = makeReferenceCheckWriteStatements(yield* SqlClient.SqlClient)

    return ReferenceCheckRepository.of({
      updateFragments: Effect.fn('EditorialWork.SqlReferenceCheckRepository.updateFragments')(
        ({ itemId, fragments }) =>
          statements
            .updateFragments({ itemId, fragments })
            .pipe(InfrastructureError.wrap('ReferenceCheckRepository')),
      ),
      add: Effect.fn('EditorialWork.SqlReferenceCheckRepository.add')(check =>
        statements.addCheck(check).pipe(InfrastructureError.wrap('ReferenceCheckRepository')),
      ),
      lockActive: Effect.fn('EditorialWork.SqlReferenceCheckRepository.lockActive')(
        ({ fromEditionId, toEditionId }, statuses) => {
          const request = { fromEditionId, toEditionId, statuses }

          return statements
            .lockActiveCheckTargets(request)
            .pipe(
              Effect.andThen(statements.lockActiveChecks(request)),
              InfrastructureError.wrap('ReferenceCheckRepository'),
            )
        },
      ),
      lockActiveOfEdition: Effect.fn(
        'EditorialWork.SqlReferenceCheckRepository.lockActiveOfEdition',
      )((editionId, statuses) =>
        statements
          .lockActiveChecksOfEdition({ editionId, statuses })
          .pipe(InfrastructureError.wrap('ReferenceCheckRepository')),
      ),
      removeOfEdition: Effect.fn('EditorialWork.SqlReferenceCheckRepository.removeOfEdition')(
        editionId =>
          statements
            .deleteChecksOfEdition(editionId)
            .pipe(InfrastructureError.wrap('ReferenceCheckRepository')),
      ),
      addDecision: Effect.fn('EditorialWork.SqlReferenceCheckRepository.addDecision')(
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
            .pipe(InfrastructureError.wrap('ReferenceCheckRepository')),
      ),
      addVerification: Effect.fn('EditorialWork.SqlReferenceCheckRepository.addVerification')(
        (itemId, author, reasoning) =>
          statements
            .addVerification({ itemId, authorId: Option.some(author), reasoning })
            .pipe(InfrastructureError.wrap('ReferenceCheckRepository')),
      ),
    })
  }),
)
