import { Deferred, Effect, Fiber, Schedule } from 'effect'
import type { Statement } from 'effect/sql'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { overlapStatements } from './OverlapStatements.js'

export const lockTable = (table: Statement.Fragment) =>
  overlapStatements.pipe(Effect.flatMap(statements => statements.lockTable(table)))

export const lockTableWrites = (table: Statement.Fragment) =>
  overlapStatements.pipe(Effect.flatMap(statements => statements.lockTableWrites(table)))

const blockedBehind =
  (statements: Effect.Success<typeof overlapStatements>, holder: number) => (waiters: number) =>
    statements.findBlocked({ holder, waiters }).pipe(
      Effect.repeat({
        until: ({ blocked }) => blocked,
        schedule: Schedule.spaced('10 millis'),
      }),
      Effect.timeout('10 seconds'),
      Effect.asVoid,
    )

const whileHeld = <A, E, R, B, E2, E3, R3>(
  first: Effect.Effect<A, E, R>,
  queue: (blocked: ReturnType<typeof blockedBehind>) => Effect.Effect<Fiber.Fiber<B, E2>, E3, R3>,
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

    const queued = yield* queue(blockedBehind(statements, pid))

    yield* Deferred.succeed(release, undefined)

    return [yield* Fiber.join(holding), yield* Fiber.join(queued)] as const
  })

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
  whileHeld(first, blocked =>
    Effect.gen(function* () {
      const waiting = yield* Effect.forkScoped(second)

      yield* blocked(waiters)
      yield* whileWaiting

      return waiting
    }),
  )

export const overlapInTurn = <A, E, R, B, E2, R2, C, E3, R3>(
  holder: Effect.Effect<A, E, R>,
  first: Effect.Effect<B, E2, R2>,
  second: Effect.Effect<C, E3, R3>,
) =>
  whileHeld(holder, blocked =>
    Effect.gen(function* () {
      const ahead = yield* Effect.forkScoped(first)

      yield* blocked(1)

      const behind = yield* Effect.forkScoped(second)

      yield* blocked(2)

      return yield* Effect.forkScoped(Effect.all([Fiber.join(ahead), Fiber.join(behind)]))
    }),
  )
