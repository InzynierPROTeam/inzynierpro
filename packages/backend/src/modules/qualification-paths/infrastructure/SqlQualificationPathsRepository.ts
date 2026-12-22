import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { QualificationPathsRepository } from '~backend/modules/qualification-paths/application/QualificationPathsRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeQualificationPathStatements } from './QualificationPathsStatements.js'

export const layer = Layer.effect(
  QualificationPathsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationPathStatements(sql)

    return QualificationPathsRepository.of({
      lock: Effect.fn('QualificationPathsRepository.lock')(
        id => statements.lock(id),
        InfrastructureError.wrap('QualificationPathsRepository'),
      ),
      lockExclusively: Effect.fn('QualificationPathsRepository.lockExclusively')(
        id => statements.lockExclusively(id),
        InfrastructureError.wrap('QualificationPathsRepository'),
      ),
    })
  }),
)
