import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class QualificationPathRepository extends Context.Service<
  QualificationPathRepository,
  {
    readonly lockShared: (id: QualificationPathId) => Effect.Effect<void, InfrastructureError>
    readonly lockExclusive: (id: QualificationPathId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/qualifications/QualificationPathRepository') {}
