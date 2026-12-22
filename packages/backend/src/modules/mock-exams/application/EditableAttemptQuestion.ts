import type { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect, Option } from 'effect'

import * as AttemptDraftPolicy from '../domain/AttemptDraftPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { AttemptQuestionNotFound } from './MockExamApplicationErrors.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const required = <A>(found: Option.Option<A>) =>
  Effect.fromOption(found).pipe(Effect.mapError(() => new AttemptQuestionNotFound()))

export const lockEditableQuestion = Effect.fn('EditableAttemptQuestion.lockEditableQuestion')(
  function* (key: AttemptKey, position: AttemptQuestionPosition) {
    const mockExamAttemptRepository = yield* MockExamAttemptRepository

    yield* requireLockedExamAccess(key.userId, key.pathId)

    const attempt = yield* required(yield* mockExamAttemptRepository.lock(key))

    yield* AttemptDraftPolicy.requireEditable(attempt, yield* DateTime.now)

    return yield* required(yield* mockExamAttemptRepository.question(attempt.id, position))
  },
)
