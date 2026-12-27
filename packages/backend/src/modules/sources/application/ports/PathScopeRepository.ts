import type { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ScopeDocument, ScopeSession } from '../../domain/syllabi/SyllabusScopeRules.js'

export class PathScopeRepository extends Context.Service<
  PathScopeRepository,
  {
    readonly lock: (pathId: QualificationPathId) => Effect.Effect<void, InfrastructureError>
    readonly register: (
      pathId: QualificationPathId,
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<ReadonlyArray<ReferenceDocumentId>, InfrastructureError>
    readonly addVersion: (version: {
      readonly pathId: QualificationPathId
      readonly label: string
      readonly actsLabel: Option.Option<string>
      readonly standardsLabel: Option.Option<string>
      readonly previousVersionId: Option.Option<PathScopeVersionId>
      readonly sessions: ReadonlyArray<ScopeSession>
      readonly documents: ReadonlyArray<ScopeDocument>
    }) => Effect.Effect<{ readonly id: PathScopeVersionId }, InfrastructureError>
    readonly reorder: (
      pathId: QualificationPathId,
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/sources/PathScopeRepository') {}
