import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChangedOralQuestion, ChangedWrittenQuestion } from '../../domain/ChangedQuestion.js'
import type {
  MaterialUpdateWindow,
  QuestionEvent,
  ScopeVersionChange,
} from '../../domain/MaterialUpdate.js'

export type PathMaterialUpdate = {
  readonly pathId: QualificationPathId
  readonly materialUpdateId: MaterialUpdateId
}

export class MaterialUpdateReader extends Context.Service<
  MaterialUpdateReader,
  {
    readonly questionEvents: (
      pathId: QualificationPathId,
      window: MaterialUpdateWindow,
    ) => Effect.Effect<
      {
        readonly written: ReadonlyArray<QuestionEvent<WrittenQuestionId>>
        readonly oral: ReadonlyArray<QuestionEvent<OralQuestionId>>
      },
      InfrastructureError
    >
    readonly scopeChanges: (
      pathId: QualificationPathId,
      window: MaterialUpdateWindow,
    ) => Effect.Effect<ReadonlyArray<ScopeVersionChange>, InfrastructureError>
    readonly studying: (
      pathId: QualificationPathId,
      versionId: PathScopeVersionId,
      userIds: ReadonlyArray<UserId>,
    ) => Effect.Effect<ReadonlyArray<UserId>, InfrastructureError>
    readonly exists: (
      materialUpdate: PathMaterialUpdate,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly writtenQuestions: (
      materialUpdate: PathMaterialUpdate,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ChangedWrittenQuestion>, InfrastructureError | InvalidCursor>
    readonly oralQuestions: (
      materialUpdate: PathMaterialUpdate,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ChangedOralQuestion>, InfrastructureError | InvalidCursor>
  }
>()('backend/material-updates/MaterialUpdateReader') {}
