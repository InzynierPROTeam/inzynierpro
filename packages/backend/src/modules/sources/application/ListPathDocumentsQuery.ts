import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { ReferenceDocumentReader } from './ports/ReferenceDocumentReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('ListPathDocumentsQuery.execute')(function* (input: Input) {
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(input.userId, input.pathId)

  const referenceDocumentReader = yield* ReferenceDocumentReader

  return yield* referenceDocumentReader.pathDocuments(input.pathId, input.page)
})
