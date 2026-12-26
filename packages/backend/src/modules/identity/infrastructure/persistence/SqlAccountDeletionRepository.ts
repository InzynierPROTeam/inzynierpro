import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccountDeletionRepository } from '../../application/ports/AccountDeletionRepository.js'
import { makeAccountDeletionStatements } from './AccountDeletionStatements.js'

export const layer = Layer.effect(
  AccountDeletionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeAccountDeletionStatements(sql)

    return AccountDeletionRepository.of({
      requestDeletion: Effect.fn('Identity.SqlAccountDeletionRepository.requestDeletion')(
        function* (userId, requestedAt) {
          yield* statements.requestDeletion({ userId, requestedAt })
        },
        InfrastructureError.wrap('AccountDeletionRepository'),
      ),
      lockAccountPendingDeletion: Effect.fn(
        'Identity.SqlAccountDeletionRepository.lockAccountPendingDeletion',
      )(function* (userId) {
        const account = yield* statements.lockAccountPendingDeletion(userId)

        return Option.isSome(account)
      }, InfrastructureError.wrap('AccountDeletionRepository')),
      deleteUser: Effect.fn('Identity.SqlAccountDeletionRepository.deleteUser')(function* (userId) {
        yield* statements.deleteSessions(userId)
        yield* statements.deleteAccounts(userId)
        yield* statements.deleteEmailCodes(userId)
        yield* statements.deleteUser(userId)
      }, InfrastructureError.wrap('AccountDeletionRepository')),
    })
  }),
)
