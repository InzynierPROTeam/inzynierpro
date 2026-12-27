import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class PathScopeRepository extends Context.Service<
  PathScopeRepository,
  {
    readonly lock: (pathId: QualificationPathId) => Effect.Effect<void, InfrastructureError>
    readonly reorder: (
      pathId: QualificationPathId,
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/sources/PathScopeRepository') {}
