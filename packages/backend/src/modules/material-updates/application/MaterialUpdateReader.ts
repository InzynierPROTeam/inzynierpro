import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'

import type { ChangedOralQuestion, ChangedWrittenQuestion } from '../domain/ChangedQuestionModel.js'
import type { MaterialUpdateWindow, QuestionEvent } from '../domain/MaterialUpdateModel.js'
import type { MaterialUpdatesReadError } from './Errors.js'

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
      MaterialUpdatesReadError
    >
    readonly exists: (
      materialUpdate: PathMaterialUpdate,
    ) => Effect.Effect<boolean, MaterialUpdatesReadError>
    readonly writtenQuestions: (
      materialUpdate: PathMaterialUpdate,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ChangedWrittenQuestion>, MaterialUpdatesReadError | InvalidCursor>
    readonly oralQuestions: (
      materialUpdate: PathMaterialUpdate,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ChangedOralQuestion>, MaterialUpdatesReadError | InvalidCursor>
  }
>()('api/modules/material-updates/MaterialUpdateReader') {}
