import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'

import type { QualificationProcessWriteError } from './errors.js'
import { QualificationChecklistRepository } from './qualification-checklist.repository.js'

export class ChecklistDataService extends Context.Service<
  ChecklistDataService,
  {
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, QualificationProcessWriteError>
  }
>()('api/modules/qualification-process/ChecklistDataService') {
  static readonly layer = Layer.effect(
    ChecklistDataService,
    Effect.gen(function* () {
      const qualificationChecklistRepository = yield* QualificationChecklistRepository

      return ChecklistDataService.of({
        resetPath: Effect.fn('ChecklistDataService.resetPath')((userId, pathId) =>
          qualificationChecklistRepository.resetPath(userId, pathId),
        ),
      })
    }),
  )
}
