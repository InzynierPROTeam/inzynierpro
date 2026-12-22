import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toUserLockError } from '../application/Errors.js'
import { UserLockRepository } from '../application/UserLockRepository.js'
import { makeUserLockStatements } from './UserLockStatements.js'

export const layer = Layer.effect(
  UserLockRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeUserLockStatements(sql)

    return UserLockRepository.of({
      lockUser: Effect.fn('UserLockRepository.lockUser')(
        userId => statements.lockUser(userId),
        toUserLockError,
      ),
    })
  }),
)
