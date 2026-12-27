import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChamberDataCheckRepository } from '../../application/ports/ChamberDataCheckRepository.js'
import { makeChamberDataCheckWriteStatements } from './ChamberDataCheckWriteStatements.js'

export const layer = Layer.effect(
  ChamberDataCheckRepository,
  Effect.gen(function* () {
    const statements = makeChamberDataCheckWriteStatements(yield* SqlClient.SqlClient)

    const locked = statements.lockChecks().pipe(Effect.andThen(statements.findOpen()))

    const lockOpen = locked.pipe(
      InfrastructureError.wrap('ChamberDataCheckRepository'),
      Effect.withSpan('EditorialWork.SqlChamberDataCheckRepository.lockOpen'),
    )

    return ChamberDataCheckRepository.of({
      lockOpen,
      add: Effect.fn('EditorialWork.SqlChamberDataCheckRepository.add')(function* (itemId, reason) {
        yield* statements.addCheck({ itemId, reason })
      }, InfrastructureError.wrap('ChamberDataCheckRepository')),
    })
  }),
)
