import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toQualificationPathsWriteError } from '~backend/modules/qualification-paths/application/Errors.js'
import { QualificationPathsRepository } from '~backend/modules/qualification-paths/application/QualificationPathsRepository.js'

import { makeQualificationPathStatements } from './QualificationPathsStatements.js'

export const layer = Layer.effect(
  QualificationPathsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationPathStatements(sql)

    return QualificationPathsRepository.of({
      lock: Effect.fn('QualificationPathsRepository.lock')(
        id => statements.lock(id),
        toQualificationPathsWriteError,
      ),
      lockExclusively: Effect.fn('QualificationPathsRepository.lockExclusively')(
        id => statements.lockExclusively(id),
        toQualificationPathsWriteError,
      ),
    })
  }),
)
