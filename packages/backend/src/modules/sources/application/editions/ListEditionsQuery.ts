import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import { SourceReader } from '../ports/SourceReader.js'

type Input = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
  readonly page: OffsetPageRequest<never>
}

export const execute = Effect.fn('Sources.ListEditionsQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const sourceReader = yield* SourceReader

  if (Option.isNone(yield* sourceReader.find(input.documentId))) {
    return yield* new ReferenceDocumentNotFound()
  }

  return yield* sourceReader.editions(input.documentId, input.page)
})
