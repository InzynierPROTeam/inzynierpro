import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
  readonly page: OffsetPageRequest<never>
}

export const execute = Effect.fn('Sources.ListRelocationsQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const referenceDocuments = yield* ReferenceDocuments
  yield* referenceDocuments.requireEdition(input.editionId)

  const sourceReader = yield* SourceReader

  return yield* sourceReader.relocations(input.editionId, input.page)
})
