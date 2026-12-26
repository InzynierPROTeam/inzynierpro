import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import type { Transaction } from '~backend/runtime/database/Transaction.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { type AttemptExpired, MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import { finishAttempt } from './AttemptFinalization.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const expireAttempt = Effect.fn('MockExams.AttemptExpiry.expireAttempt')(function* (
  key: AttemptKey,
) {
  const userLocks = yield* UserLocks
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  yield* userLocks.lockUser(key.userId)

  const locked = yield* mockExamAttemptRepository.lock(key)

  if (Option.isSome(locked)) {
    const events = yield* MockExamAttemptDecider.decide(
      locked.value,
      MockExamAttemptDecider.AttemptCommand.Expire({ at: yield* DateTime.now }),
    )

    yield* finishAttempt(locked.value, events)
  }
})

export const expireDueAttempt = Effect.fn('MockExams.AttemptExpiry.expireDueAttempt')(function* (
  transaction: Transaction['Service'],
  userId: UserId,
  pathId: QualificationPathId,
) {
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const unfinished = yield* mockExamAttemptReader.unfinished(userId, pathId)
  const now = yield* DateTime.now

  const due = unfinished.pipe(
    Option.map(({ attempt }) => attempt),
    Option.filter(attempt => AttemptClockPolicy.isDue(attempt, now)),
  )

  if (Option.isSome(due)) {
    yield* transaction.run(expireAttempt({ userId, pathId, attemptId: due.value.id }))
  }

  return due
})

export const refuseExpired =
  (transaction: Transaction['Service'], key: AttemptKey) =>
  <A, E, R>(operation: Effect.Effect<A, E | AttemptExpired, R>) =>
    operation.pipe(
      Effect.catchTag('AttemptExpired', () =>
        transaction
          .run(expireAttempt(key))
          .pipe(Effect.andThen(Effect.fail(new MockExamAttemptNotInProgress()))),
      ),
    )
