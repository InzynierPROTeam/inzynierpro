import { expect } from '@effect/vitest'
import { Data, Effect } from 'effect'
import { SqlError } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { integration } from '~backend/testing/SharedApi.js'
import { transactionProbe } from '~backend/testing/TransactionProbeStatements.js'

import { Transaction } from './Transaction.js'

class Refused extends Data.TaggedError('Refused') {}

integration('Transaction.run', it => {
  it.effect('rolls back a business failure and returns it unchanged', () =>
    Effect.gen(function* () {
      const table = yield* transactionProbe('transaction_rollback_probe')
      const transaction = yield* Transaction
      const refused = new Refused()

      const failure = yield* transaction
        .run(table.add(1).pipe(Effect.andThen(Effect.fail(refused))))
        .pipe(Effect.flip)

      expect(failure).toBe(refused)
      expect(yield* table.values).toEqual([])
    }).pipe(Effect.provide(Transaction.layer), Effect.scoped),
  )

  it.effect('returns a failed statement of the operation as it was', () =>
    Effect.gen(function* () {
      const table = yield* transactionProbe('transaction_statement_probe')
      const transaction = yield* Transaction

      const lost = new SqlError.SqlError({
        reason: new SqlError.ConnectionError({ cause: new Error('lost in the operation') }),
      })

      const failure = yield* transaction
        .run(table.add(1).pipe(Effect.andThen(Effect.fail(lost))))
        .pipe(Effect.flip)

      expect(failure).toBe(lost)
      expect(yield* table.values).toEqual([])
    }).pipe(Effect.provide(Transaction.layer), Effect.scoped),
  )

  it.effect('undoes only the inner work of a caught nested failure', () =>
    Effect.gen(function* () {
      const table = yield* transactionProbe('transaction_savepoint_probe')
      const transaction = yield* Transaction

      yield* transaction.run(
        Effect.gen(function* () {
          yield* table.add(1)
          yield* transaction
            .run(table.add(2).pipe(Effect.andThen(Effect.fail(new Refused()))))
            .pipe(Effect.catchTag('Refused', () => Effect.void))
          yield* table.add(3)
        }),
      )

      expect(yield* table.values).toEqual([1, 3])
    }).pipe(Effect.provide(Transaction.layer), Effect.scoped),
  )

  it.effect('turns a failed commit into an infrastructure error', () =>
    Effect.gen(function* () {
      const table = yield* transactionProbe('transaction_commit_probe')
      const transaction = yield* Transaction

      const failure = yield* transaction
        .run(table.add(1).pipe(Effect.andThen(table.add(1))))
        .pipe(Effect.flip)

      expect(failure).toBeInstanceOf(InfrastructureError)
      expect(failure).toMatchObject({ service: 'Transaction' })
      expect(yield* table.values).toEqual([])
    }).pipe(Effect.provide(Transaction.layer), Effect.scoped),
  )
})
