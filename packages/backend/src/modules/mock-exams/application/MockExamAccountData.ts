import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export class MockExamAccountData extends Context.Service<
  MockExamAccountData,
  {
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/mock-exams/MockExamAccountData') {
  static readonly layer = Layer.effect(
    MockExamAccountData,
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository

      return MockExamAccountData.of({
        resetPath: Effect.fn('MockExams.MockExamAccountData.resetPath')((userId, pathId) =>
          mockExamAttemptRepository.deletePathAttempts(userId, pathId),
        ),
      })
    }),
  )
}
