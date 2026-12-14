import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toQualificationPathsWriteError } from '~api/modules/qualification-paths/application/errors.js'
import { QualificationPathsRepository } from '~api/modules/qualification-paths/application/qualification-paths.repository.js'

import { makeQualificationPathStatements } from './qualification-paths.statements.postgres.js'

export const QualificationPathsRepositoryLive = Layer.effect(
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
