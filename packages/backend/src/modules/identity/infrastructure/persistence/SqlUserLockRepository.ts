import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { UserLockRepository } from '../../application/ports/UserLockRepository.js'
import { makeUserLockStatements } from './UserLockStatements.js'

export const layer = Layer.effect(
  UserLockRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeUserLockStatements(sql)

    return UserLockRepository.of({
      lockUser: Effect.fn('Identity.SqlUserLockRepository.lockUser')(
        userId => statements.lockUser(userId),
        InfrastructureError.wrap('UserLockRepository'),
      ),
      lockUsersNotPendingDeletion: Effect.fn(
        'Identity.SqlUserLockRepository.lockUsersNotPendingDeletion',
      )(function* (userIds) {
        const locked = yield* statements.lockUsersNotPendingDeletion(userIds)

        return locked.map(user => user.id)
      }, InfrastructureError.wrap('UserLockRepository')),
    })
  }),
)
