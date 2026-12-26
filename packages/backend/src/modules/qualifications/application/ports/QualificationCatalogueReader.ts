import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  PathSelection,
  QualificationKind,
  QualificationPath,
  QualificationScope,
  Specialization,
} from '../../domain/QualificationPath.js'

export class QualificationCatalogueReader extends Context.Service<
  QualificationCatalogueReader,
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
>()('backend/qualifications/QualificationCatalogueReader') {}
