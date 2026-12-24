import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { MaterialUpdateNotFound } from '../domain/Errors.js'
import { MaterialUpdateReader, type PathMaterialUpdate } from './MaterialUpdateReader.js'

const requireMaterialUpdate = Effect.fn('MaterialUpdates.requireMaterialUpdate')(function* (
  materialUpdate: PathMaterialUpdate,
) {
  const materialUpdateReader = yield* MaterialUpdateReader

  if (!(yield* materialUpdateReader.exists(materialUpdate))) {
    return yield* new MaterialUpdateNotFound()
  }
})

export const getChangedWrittenQuestions = Effect.fn('MaterialUpdates.getChangedWrittenQuestions')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    materialUpdateId: MaterialUpdateId,
    page: CursorPageRequest,
  ) {
    yield* PreparationAccess.use(access =>
      access.require(userId, pathId, { part: writtenExamAccess }),
    )
    yield* requireMaterialUpdate({ pathId, materialUpdateId })
    const materialUpdateReader = yield* MaterialUpdateReader

    return yield* materialUpdateReader.writtenQuestions({ pathId, materialUpdateId }, page)
  },
)

export const getChangedOralQuestions = Effect.fn('MaterialUpdates.getChangedOralQuestions')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    materialUpdateId: MaterialUpdateId,
    page: CursorPageRequest,
  ) {
    yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
    yield* requireMaterialUpdate({ pathId, materialUpdateId })
    const materialUpdateReader = yield* MaterialUpdateReader

    return yield* materialUpdateReader.oralQuestions({ pathId, materialUpdateId }, page)
  },
)
