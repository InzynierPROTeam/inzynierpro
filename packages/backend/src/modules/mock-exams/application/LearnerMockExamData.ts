import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export class LearnerMockExamData extends Context.Service<
  LearnerMockExamData,
  {
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/mock-exams/LearnerMockExamData') {
  static readonly layer = Layer.effect(
    LearnerMockExamData,
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository

      return LearnerMockExamData.of({
        resetPath: Effect.fn('LearnerMockExamData.resetPath')((userId, pathId) =>
          mockExamAttemptRepository.deletePathAttempts(userId, pathId),
        ),
      })
    }),
  )
}
