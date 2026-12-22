import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { EliBuildRepository } from '../application/eli-build.repository.js'
import { toLearningContentWriteError } from '../application/errors.js'
import { makeEliBuildStatements } from './eli-build.statements.postgres.js'

export const layer = Layer.effect(
  EliBuildRepository,
  Effect.gen(function* () {
    const statements = makeEliBuildStatements(yield* SqlClient.SqlClient)

    return EliBuildRepository.of({
      create: Effect.fn('EliBuildRepository.create')(function* (identifier, amendments) {
        return yield* statements.create({ identifier, amendments })
      }, toLearningContentWriteError),
      complete: Effect.fn('EliBuildRepository.complete')(function* (id, editionId, report) {
        yield* statements.complete({
          id,
          editionId: Option.some(editionId),
          report: Option.some(report),
        })
      }, toLearningContentWriteError),
    })
  }),
)
