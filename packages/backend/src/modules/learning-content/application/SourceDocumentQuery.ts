import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import type { OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { UnknownReferenceDocument } from '../domain/Errors.js'
import { SourceReader } from './SourceReader.js'

export const listDocuments = Effect.fn('LearningContent.listDocuments')(function* (
  userId: UserId,
  request: OffsetPageRequest<never>,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, sourcesManagePermission))

  return yield* (yield* SourceReader).list(request)
})

export const getDocument = Effect.fn('LearningContent.getDocument')(function* (
  userId: UserId,
  id: ReferenceDocumentId,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, sourcesManagePermission))
  const found = yield* (yield* SourceReader).find(id)

  if (Option.isNone(found)) {
    return yield* new UnknownReferenceDocument()
  }

  return found.value
})
