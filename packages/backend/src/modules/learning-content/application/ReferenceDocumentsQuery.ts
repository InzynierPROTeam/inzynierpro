import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { ReferenceDocumentReader } from './ReferenceDocumentReader.js'

export const getReferenceDocuments = Effect.fn('LearningContent.getReferenceDocuments')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  page: CursorPageRequest,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId))

  const referenceDocumentReader = yield* ReferenceDocumentReader

  return yield* referenceDocumentReader.pathDocuments(pathId, page)
})
