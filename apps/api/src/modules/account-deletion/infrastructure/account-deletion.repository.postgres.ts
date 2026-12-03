import { DateTime, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { AccountDeletionRepository } from '../application/account-deletion.repository.js'
import { AccountDeletionWriteError } from '../application/errors.js'

export const AccountDeletionRepositoryLive = Layer.effect(
  AccountDeletionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return AccountDeletionRepository.of({
      requestDeletion: Effect.fn('AccountDeletionRepository.requestDeletion')(
        function* (userId, requestedAt) {
          const requested = DateTime.formatIso(requestedAt)

          yield* sql`UPDATE users SET deletion_requested_at=COALESCE(deletion_requested_at,${requested}) WHERE id=${userId}`
        },
        Effect.mapError(cause => new AccountDeletionWriteError({ cause })),
      ),
      lockAccountPendingDeletion: Effect.fn('AccountDeletionRepository.lockAccountPendingDeletion')(
        function* (userId) {
          const rows =
            yield* sql`SELECT 1 FROM users WHERE id=${userId} AND deletion_requested_at IS NOT NULL LIMIT 1 FOR UPDATE`

          return rows.length > 0
        },
        Effect.mapError(cause => new AccountDeletionWriteError({ cause })),
      ),
      deleteUser: Effect.fn('AccountDeletionRepository.deleteUser')(
        function* (userId) {
          yield* sql`DELETE FROM auth_sessions WHERE user_id=${userId}`
          yield* sql`DELETE FROM auth_accounts WHERE user_id=${userId}`
          yield* sql`DELETE FROM users WHERE id=${userId}`
        },
        Effect.mapError(cause => new AccountDeletionWriteError({ cause })),
      ),
    })
  }),
)
