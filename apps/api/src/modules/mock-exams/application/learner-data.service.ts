import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'

import type { MockExamWriteError } from './errors.js'
import { MockExamRepository } from './mock-exam.repository.js'

export class MockExamDataService extends Context.Service<
  MockExamDataService,
  {
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, MockExamWriteError>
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
