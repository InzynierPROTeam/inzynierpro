import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChamberDataCheckReader } from '../../application/ports/ChamberDataCheckReader.js'
import { makeChamberDataCheckReadStatements } from './ChamberDataCheckReadStatements.js'

export const layer = Layer.effect(
  ChamberDataCheckReader,
  Effect.gen(function* () {
    const statements = makeChamberDataCheckReadStatements(yield* SqlClient.SqlClient)

    return ChamberDataCheckReader.of({
      find: Effect.fn('EditorialWork.SqlChamberDataCheckReader.find')(function* (itemId) {
        return yield* statements.findCheck(itemId)
      }, InfrastructureError.wrap('ChamberDataCheckReader')),
    })
  }),
)
