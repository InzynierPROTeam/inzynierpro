import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { PathSelection, QualificationPath } from '../domain/QualificationPath.js'
import { QualificationCatalogueReader } from './ports/QualificationCatalogueReader.js'
import { QualificationPathRepository } from './ports/QualificationPathRepository.js'

export class QualificationPaths extends Context.Service<
  QualificationPaths,
  {
    readonly resolve: (
      selection: PathSelection,
    ) => Effect.Effect<Option.Option<QualificationPath>, InfrastructureError>
    readonly page: (
      after: Option.Option<QualificationPathId>,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly lockShared: (pathId: QualificationPathId) => Effect.Effect<void, InfrastructureError>
    readonly lockExclusive: (
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/qualifications/QualificationPaths') {
  static readonly layer = Layer.effect(
    QualificationPaths,
    Effect.gen(function* () {
      const qualificationCatalogueReader = yield* QualificationCatalogueReader
      const qualificationPathRepository = yield* QualificationPathRepository

      return QualificationPaths.of({
        resolve: Effect.fn('Qualifications.QualificationPaths.resolve')(selection =>
          qualificationCatalogueReader.resolve(selection),
        ),
        page: Effect.fn('Qualifications.QualificationPaths.page')((after, limit) =>
          qualificationCatalogueReader.pathIds(after, limit),
        ),
        lockShared: Effect.fn('Qualifications.QualificationPaths.lockShared')(pathId =>
          qualificationPathRepository.lockShared(pathId),
        ),
        lockExclusive: Effect.fn('Qualifications.QualificationPaths.lockExclusive')(pathId =>
          qualificationPathRepository.lockExclusive(pathId),
        ),
      })
    }),
  )
}
