import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { UnreviewedBuildRepository } from '../application/ports/UnreviewedBuildRepository.js'
import { makeUnreviewedBuildStatements } from './UnreviewedBuildStatements.js'

export const layer = Layer.effect(
  UnreviewedBuildRepository,
  Effect.gen(function* () {
    const statements = makeUnreviewedBuildStatements(yield* SqlClient.SqlClient)

    return UnreviewedBuildRepository.of({
      lockNext: statements
        .lockUnreviewedBuild()
        .pipe(
          InfrastructureError.wrap('UnreviewedBuildRepository'),
          Effect.withSpan('SqlUnreviewedBuildRepository.lockNext'),
        ),
    })
  }),
)
