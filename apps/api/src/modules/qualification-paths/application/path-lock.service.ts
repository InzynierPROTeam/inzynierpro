import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'

import type { QualificationPathsWriteError } from './errors.js'
import { QualificationPathsRepository } from './qualification-paths.repository.js'

export class PathLockService extends Context.Service<
  PathLockService,
  {
    readonly lock: (
      pathId: QualificationPathId,
    ) => Effect.Effect<void, QualificationPathsWriteError>
    readonly lockExclusively: (
      pathId: QualificationPathId,
    ) => Effect.Effect<void, QualificationPathsWriteError>
  }
>()('api/modules/qualification-paths/PathLockService') {
  static readonly layer = Layer.effect(
    PathLockService,
    Effect.gen(function* () {
      const qualificationPathsRepository = yield* QualificationPathsRepository

      return PathLockService.of({
        lock: Effect.fn('PathLockService.lock')(pathId =>
          qualificationPathsRepository.lock(pathId),
        ),
        lockExclusively: Effect.fn('PathLockService.lockExclusively')(pathId =>
          qualificationPathsRepository.lockExclusively(pathId),
        ),
      })
    }),
  )
}
