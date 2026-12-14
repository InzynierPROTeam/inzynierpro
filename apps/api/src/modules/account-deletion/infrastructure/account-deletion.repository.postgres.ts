import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { AccountDeletionRepository } from '../application/account-deletion.repository.js'
import { toAccountDeletionWriteError } from '../application/errors.js'
import { makeAccountDeletionStatements } from './account-deletion.statements.postgres.js'

export const AccountDeletionRepositoryLive = Layer.effect(
  AccountDeletionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeAccountDeletionStatements(sql)

    return AccountDeletionRepository.of({
      requestDeletion: Effect.fn('AccountDeletionRepository.requestDeletion')(function* (
        userId,
        requestedAt,
      ) {
        yield* statements.requestDeletion({ userId, requestedAt })
      }, toAccountDeletionWriteError),
      lockAccountPendingDeletion: Effect.fn('AccountDeletionRepository.lockAccountPendingDeletion')(
        function* (userId) {
          const account = yield* statements.lockAccountPendingDeletion(userId)

          return Option.isSome(account)
        },
        toAccountDeletionWriteError,
      ),
      deleteUser: Effect.fn('AccountDeletionRepository.deleteUser')(function* (userId) {
        yield* statements.deleteSessions(userId)
        yield* statements.deleteAccounts(userId)
        yield* statements.deleteUser(userId)
      }, toAccountDeletionWriteError),
    })
  }),
)
