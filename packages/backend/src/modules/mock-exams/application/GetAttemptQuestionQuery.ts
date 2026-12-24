import {
  type AttemptQuestionPosition,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { MockExamAttemptPaused } from '../domain/MockExamErrors.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

type Input = AttemptKey & { readonly position: AttemptQuestionPosition }

export const execute = Effect.fn('GetAttemptQuestionQuery.execute')(function* ({
  position,
  ...key
}: Input) {
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(key.userId, key.pathId, { part: writtenExamAccess })

  const found = yield* mockExamAttemptReader.question(key, position)

  if (Option.exists(found, ({ status }) => status === pausedAttempt)) {
    return yield* new MockExamAttemptPaused()
  }

  return Option.map(found, ({ question }) => question)
})
