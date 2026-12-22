import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliBuildRepository } from '../application/EliBuildRepository.js'
import { makeEliBuildStatements } from './EliBuildStatements.js'

export const layer = Layer.effect(
  EliBuildRepository,
  Effect.gen(function* () {
    const statements = makeEliBuildStatements(yield* SqlClient.SqlClient)

    return EliBuildRepository.of({
      create: Effect.fn('EliBuildRepository.create')(function* (identifier, amendments) {
        return yield* statements.create({ identifier, amendments })
      }, InfrastructureError.wrap('EliBuildRepository')),
      complete: Effect.fn('EliBuildRepository.complete')(function* (id, editionId, report) {
        yield* statements.complete({
          id,
          editionId: Option.some(editionId),
          report: Option.some(report),
        })
      }, InfrastructureError.wrap('EliBuildRepository')),
    })
  }),
)
