import { DateTime, Effect, Option } from 'effect'

import { type AttemptKey, MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { MockExamAttemptNotFound } from './MockExamApplicationErrors.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const transitionAttempt = Effect.fn('AttemptTransition.transitionAttempt')(function* (
  key: AttemptKey,
  commandAt: (at: DateTime.Utc) => MockExamAttemptDecider.AttemptCommand,
) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  yield* requireLockedExamAccess(key.userId, key.pathId)

  const locked = yield* mockExamAttemptRepository.lock(key)

  if (Option.isNone(locked)) {
    return yield* new MockExamAttemptNotFound()
  }

  const events = yield* MockExamAttemptDecider.decide(locked.value, commandAt(yield* DateTime.now))
  const next = events.reduce(MockExamAttemptDecider.evolve, locked.value)

  if (events.length === 0 || MockExamAttempt.guards.Finished(next)) {
    return Option.none()
  }

  yield* mockExamAttemptRepository.save(next)

  return Option.some(next)
})
