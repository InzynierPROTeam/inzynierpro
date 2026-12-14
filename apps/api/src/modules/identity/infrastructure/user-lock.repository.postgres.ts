import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toUserLockError } from '../application/errors.js'
import { UserLockRepository } from '../application/user-lock.repository.js'
import { makeUserLockStatements } from './user-lock.statements.postgres.js'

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
