import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PathScopeReader } from '../../application/ports/PathScopeReader.js'
import { makePathScopeReadStatements } from './PathScopeReadStatements.js'

export const layer = Layer.effect(
  PathScopeReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathScopeReadStatements(sql)

    return PathScopeReader.of({
      studiedBy: Effect.fn('Sources.SqlPathScopeReader.studiedBy')(
        (userId, pathId) => statements.findStudiedScope({ userId, pathId }),
        InfrastructureError.wrap('PathScopeReader'),
      ),
    })
  }),
)
