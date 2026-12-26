import { DateTime, Effect, Option } from 'effect'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { MockExamAttemptNotFound } from './MockExamApplicationErrors.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const transitionAttempt = Effect.fn('MockExams.AttemptTransition.transitionAttempt')(
  function* (
    key: AttemptKey,
    commandAt: (
      at: DateTime.Utc,
    ) => Extract<MockExamAttemptDecider.AttemptCommand, { _tag: 'Pause' | 'Resume' | 'Abandon' }>,
  ) {
    const mockExamAttemptRepository = yield* MockExamAttemptRepository

    yield* requireLockedExamAccess(key.userId, key.pathId)

    const locked = yield* mockExamAttemptRepository.lock(key)

    if (Option.isNone(locked)) {
      return yield* new MockExamAttemptNotFound()
    }

    const [event] = yield* MockExamAttemptDecider.decide(
      locked.value,
      commandAt(yield* DateTime.now),
    )

    if (event === undefined) {
      return Option.none()
    }

    const next = MockExamAttemptDecider.evolve(locked.value, event)

    yield* mockExamAttemptRepository.save(next, event, AttemptClockPolicy.pausesOf(next))

    return Option.some(next)
  },
)
