import { Deferred, Effect, Fiber, Schedule } from 'effect'
import type { Statement } from 'effect/sql'
import { Transaction } from '~backend/database/Transaction.js'

import { overlapStatements } from './OverlapStatements.js'

export const lockTable = (table: Statement.Fragment) =>
  overlapStatements.pipe(Effect.flatMap(statements => statements.lockTable(table)))

export const overlap = <A, E, R, B, E2, R2, E3 = never, R3 = never>(
  first: Effect.Effect<A, E, R>,
  second: Effect.Effect<B, E2, R2>,
  {
    waiters = 1,
    whileWaiting = Effect.void,
  }: {
    readonly waiters?: number
    readonly whileWaiting?: Effect.Effect<unknown, E3, R3>
  } = {},
) =>
  Effect.gen(function* () {
    const transaction = yield* Transaction
    const statements = yield* overlapStatements
    const holder = yield* Deferred.make<number>()
    const release = yield* Deferred.make<void>()

    const holding = yield* transaction
      .run(
        first.pipe(
          Effect.tap(() =>
            statements
              .findBackend()
              .pipe(Effect.flatMap(({ pid }) => Deferred.succeed(holder, pid))),
          ),
          Effect.tap(() => Deferred.await(release)),
        ),
      )
      .pipe(Effect.forkScoped)

    const pid = yield* Effect.raceFirst(
      Deferred.await(holder),
      Fiber.join(holding).pipe(Effect.andThen(Effect.never)),
    )

    const waiting = yield* Effect.forkScoped(second)

    yield* statements.findBlocked({ holder: pid, waiters }).pipe(
      Effect.repeat({
        until: ({ blocked }) => blocked,
        schedule: Schedule.spaced('10 millis'),
      }),
      Effect.timeout('10 seconds'),
    )
    yield* whileWaiting
    yield* Deferred.succeed(release, undefined)

    return [yield* Fiber.join(holding), yield* Fiber.join(waiting)] as const
  })
