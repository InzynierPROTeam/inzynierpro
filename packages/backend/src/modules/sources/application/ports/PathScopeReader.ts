import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  PathDocumentRecord,
  PathScopeVersionRecord,
  StudiedPathScope,
} from '../../domain/PathScopeModel.js'

export class PathScopeReader extends Context.Service<
  PathScopeReader,
  {
    readonly documents: (
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<PathDocumentRecord>, InfrastructureError>
    readonly versions: (
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<PathScopeVersionRecord>, InfrastructureError>
    readonly studiedBy: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<StudiedPathScope>, InfrastructureError>
  }
>()('backend/sources/PathScopeReader') {}
