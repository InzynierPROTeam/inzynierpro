import {
  type AttemptQuestionPosition,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Option } from 'effect'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { MockExamAttemptPaused } from '../domain/MockExamErrors.js'
import { requireExamAccess } from './ExamAccess.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

export const execute = Effect.fn('GetAttemptQuestionQuery.execute')(function* (
  key: AttemptKey,
  position: AttemptQuestionPosition,
) {
  const mockExamAttemptReader = yield* MockExamAttemptReader

  yield* requireExamAccess(key.userId, key.pathId)

  const found = yield* mockExamAttemptReader.question(key, position)

  if (Option.exists(found, ({ status }) => status === pausedAttempt)) {
    return yield* new MockExamAttemptPaused()
  }

  return Option.map(found, ({ question }) => question)
})
