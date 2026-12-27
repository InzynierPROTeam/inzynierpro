import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PathScopeRepository } from '../../application/ports/PathScopeRepository.js'
import { makePathScopeWriteStatements } from './PathScopeWriteStatements.js'

export const layer = Layer.effect(
  PathScopeRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathScopeWriteStatements(sql)

    return PathScopeRepository.of({
      lock: Effect.fn('Sources.SqlPathScopeRepository.lock')(
        pathId => statements.lockVersions(pathId),
        InfrastructureError.wrap('PathScopeRepository'),
      ),
      reorder: Effect.fn('Sources.SqlPathScopeRepository.reorder')(
        (pathId, documentIds) => statements.reorderDocuments({ pathId, documentIds }),
        InfrastructureError.wrap('PathScopeRepository'),
      ),
    })
  }),
)
