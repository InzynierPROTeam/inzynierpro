import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { MockExamAttempt } from '../domain/MockExamAttemptModel.js'
import { currentAttempt } from '../domain/MockExamAttemptRules.js'
import { MockExamReader } from './MockExamReader.js'

export class CurrentAttemptService extends Context.Service<
  CurrentAttemptService,
  {
    readonly find: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<Option.Option<MockExamAttempt>, InfrastructureError>
  }
>()('api/modules/mock-exams/CurrentAttemptService') {
  static readonly layer = Layer.effect(
    CurrentAttemptService,
    Effect.gen(function* () {
      const mockExamReader = yield* MockExamReader

      return CurrentAttemptService.of({
        find: Effect.fn('CurrentAttemptService.find')(function* (userId, pathId, attemptId) {
          const stored = yield* mockExamReader.storedAttempt(userId, pathId, attemptId)
          const now = yield* DateTime.now

          return Option.map(stored, attempt => currentAttempt(attempt, now))
        }),
      })
    }),
  )
}
