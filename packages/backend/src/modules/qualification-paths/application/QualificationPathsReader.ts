import type { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type {
  PathSelection,
  QualificationKind,
  QualificationPath,
  QualificationScope,
  Specialization,
} from '~backend/modules/qualification-paths/domain/QualificationPathModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class QualificationPathsReader extends Context.Service<
  QualificationPathsReader,
  {
    readonly specializations: (
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<Specialization>, InfrastructureError | InvalidCursor>
    readonly kinds: (
      specializationId: SpecializationId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QualificationKind>, InfrastructureError | InvalidCursor>
    readonly scopes: (
      specializationId: SpecializationId,
      kindId: QualificationKindId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QualificationScope>, InfrastructureError | InvalidCursor>
    readonly pathIds: (
      after: Option.Option<QualificationPathId>,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly resolve: (
      selection: PathSelection,
    ) => Effect.Effect<Option.Option<QualificationPath>, InfrastructureError>
  }
>()('api/modules/qualification-paths/QualificationPathsReader') {}
