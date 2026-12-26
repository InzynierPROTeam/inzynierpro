import type { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Duration, type Effect, type Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  MaterialChanges,
  MaterialUpdateRunId,
  StartedMaterialUpdate,
} from '../../domain/MaterialUpdate.js'

export class MaterialUpdateRepository extends Context.Service<
  MaterialUpdateRepository,
  {
    readonly start: (
      pathId: QualificationPathId,
      runId: MaterialUpdateRunId,
      firstLookback: Duration.Duration,
    ) => Effect.Effect<Option.Option<StartedMaterialUpdate>, InfrastructureError>
    readonly startScopeChange: (
      pathId: QualificationPathId,
      versionId: PathScopeVersionId,
      at: DateTime.Utc,
    ) => Effect.Effect<Option.Option<MaterialUpdateId>, InfrastructureError>
    readonly recordChanges: (
      materialUpdateId: MaterialUpdateId,
      changes: MaterialChanges,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/material-updates/MaterialUpdateRepository') {}
