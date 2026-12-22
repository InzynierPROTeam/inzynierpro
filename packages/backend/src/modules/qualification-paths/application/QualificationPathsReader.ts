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

import type { QualificationPathsReadError } from './Errors.js'

export class QualificationPathsReader extends Context.Service<
  QualificationPathsReader,
  {
    readonly specializations: (
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<Specialization>, QualificationPathsReadError | InvalidCursor>
    readonly kinds: (
      specializationId: SpecializationId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QualificationKind>, QualificationPathsReadError | InvalidCursor>
    readonly scopes: (
      specializationId: SpecializationId,
      kindId: QualificationKindId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QualificationScope>, QualificationPathsReadError | InvalidCursor>
    readonly pathIds: (
      after: Option.Option<QualificationPathId>,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, QualificationPathsReadError>
    readonly resolve: (
      selection: PathSelection,
    ) => Effect.Effect<Option.Option<QualificationPath>, QualificationPathsReadError>
  }
>()('api/modules/qualification-paths/QualificationPathsReader') {}
