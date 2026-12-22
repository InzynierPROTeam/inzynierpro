import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { MockExamRepository } from './MockExamRepository.js'

export class MockExamDataService extends Context.Service<
  MockExamDataService,
  {
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/mock-exams/MockExamDataService') {
  static readonly layer = Layer.effect(
    MockExamDataService,
    Effect.gen(function* () {
      const mockExamRepository = yield* MockExamRepository

      return MockExamDataService.of({
        resetPath: Effect.fn('MockExamDataService.resetPath')((userId, pathId) =>
          mockExamRepository.resetPath(userId, pathId),
        ),
      })
    }),
  )
}
