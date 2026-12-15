import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { EliBuildReader } from '../application/eli-build.reader.js'
import { toLearningContentReadError } from '../application/errors.js'
import { makeEliBuildStatements } from './eli-build.statements.postgres.js'

export const layer = Layer.effect(
  EliBuildReader,
  Effect.gen(function* () {
    const statements = makeEliBuildStatements(yield* SqlClient.SqlClient)

    return EliBuildReader.of({
      find: Effect.fn('EliBuildReader.find')(function* (id) {
        return yield* statements.find(id)
      }, toLearningContentReadError),
      latest: Effect.fn('EliBuildReader.latest')(function* (identifier, amendments) {
        return yield* statements.latest({ identifier, amendments })
      }, toLearningContentReadError),
    })
  }),
)
