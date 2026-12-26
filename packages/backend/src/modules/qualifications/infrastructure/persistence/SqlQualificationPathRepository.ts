import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { QualificationPathRepository } from '../../application/ports/QualificationPathRepository.js'
import { makeQualificationLockStatements } from './QualificationLockStatements.js'

export const layer = Layer.effect(
  QualificationPathRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationLockStatements(sql)

    return QualificationPathRepository.of({
      lockShared: Effect.fn('Qualifications.SqlQualificationPathRepository.lockShared')(
        id => statements.lockPathShared(id),
        InfrastructureError.wrap('QualificationPathRepository'),
      ),
      lockExclusive: Effect.fn('Qualifications.SqlQualificationPathRepository.lockExclusive')(
        id => statements.lockPathExclusive(id),
        InfrastructureError.wrap('QualificationPathRepository'),
      ),
    })
  }),
)
