import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class QualificationPathsRepository extends Context.Service<
  QualificationPathsRepository,
  {
    readonly lock: (id: QualificationPathId) => Effect.Effect<void, InfrastructureError>
    readonly lockExclusively: (id: QualificationPathId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/qualification-paths/QualificationPathsRepository') {}
