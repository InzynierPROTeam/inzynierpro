import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('Sources.ListPathDocumentsQuery.execute')(function* (
  input: Input,
) {
  const preparationAccess = yield* PreparationAccess

  yield* preparationAccess.require(input.userId, input.pathId)

  const referenceDocumentReader = yield* ReferenceDocumentReader

  return yield* referenceDocumentReader.pathDocuments(input.userId, input.pathId, input.page)
})
