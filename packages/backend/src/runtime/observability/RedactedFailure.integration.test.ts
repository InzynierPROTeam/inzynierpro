import { expect } from '@effect/vitest'
import { Cause, Effect, Logger } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { integration } from '~backend/testing/SharedApi.js'
import { transactionProbe } from '~backend/testing/TransactionProbeStatements.js'

import { redactCause } from './RedactedFailure.js'

const value = 987_654_321
const table = 'redaction_probe'

const duplicateValue = Effect.gen(function* () {
  const transaction = yield* Transaction
  const probe = yield* transactionProbe(table)

  return yield* transaction
    .run(probe.add(value).pipe(Effect.andThen(probe.add(value))))
    .pipe(Effect.sandbox, Effect.flip)
})

const logged = (entry: Effect.Effect<void>) =>
  Effect.gen(function* () {
    const lines: Array<string> = []

    const recorder = Logger.make(options => {
      lines.push(Logger.formatJson.log(options))
    })

    yield* entry.pipe(Effect.provide(Logger.layer([recorder])))

    return lines.join('\n')
  })

integration('a failure that reaches the log', it => {
  it.effect('names the violated constraint and the database code, never the value', () =>
    Effect.gen(function* () {
      const cause = yield* duplicateValue
      const asMessage = Effect.logError('failed', Cause.squash(cause))

      const text = yield* logged(
        Effect.logError('failed', redactCause(cause)).pipe(
          Effect.andThen(Effect.logError('failed', Cause.squash(redactCause(cause)))),
        ),
      )

      expect(yield* logged(asMessage)).toContain(String(value))
      expect(text).toContain(`code 23505, constraint ${table}_value_key`)
      expect(text).not.toContain(String(value))
    }).pipe(Effect.provide(Transaction.layer)),
  )
})
