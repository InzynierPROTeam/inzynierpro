import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { MaterialUpdateNotFound } from '../domain/MaterialUpdateErrors.js'
import { MaterialUpdateReader } from './ports/MaterialUpdateReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly materialUpdateId: MaterialUpdateId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('MaterialUpdates.GetChangedWrittenQuestionsQuery.execute')(
  function* ({ userId, pathId, materialUpdateId, page }: Input) {
    const preparationAccess = yield* PreparationAccess
    const materialUpdateReader = yield* MaterialUpdateReader

    yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })

    if (!(yield* materialUpdateReader.exists({ pathId, materialUpdateId }))) {
      return yield* new MaterialUpdateNotFound()
    }

    return yield* materialUpdateReader.writtenQuestions({ pathId, materialUpdateId }, page)
  },
)
