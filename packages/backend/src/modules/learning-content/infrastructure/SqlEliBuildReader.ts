import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliBuildReader } from '../application/EliBuildReader.js'
import { makeEliBuildStatements } from './EliBuildStatements.js'

export const layer = Layer.effect(
  EliBuildReader,
  Effect.gen(function* () {
    const statements = makeEliBuildStatements(yield* SqlClient.SqlClient)

    return EliBuildReader.of({
      find: Effect.fn('EliBuildReader.find')(function* (id) {
        return yield* statements.find(id)
      }, InfrastructureError.wrap('EliBuildReader')),
      latest: Effect.fn('EliBuildReader.latest')(function* (identifier, amendments) {
        return yield* statements.latest({ identifier, amendments })
      }, InfrastructureError.wrap('EliBuildReader')),
    })
  }),
)
