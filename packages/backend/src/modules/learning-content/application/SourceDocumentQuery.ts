import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import type { OffsetPageRequest } from '~api/lib/offset-pagination.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'

import { UnknownReferenceDocument } from '../domain/errors.js'
import { SourceReader } from './source.reader.js'

export const listDocuments = Effect.fn('LearningContent.listDocuments')(function* (
  userId: UserId,
  request: OffsetPageRequest<never>,
) {
  yield* requirePermission(userId, sourcesManagePermission)

  return yield* (yield* SourceReader).list(request)
})

export const getDocument = Effect.fn('LearningContent.getDocument')(function* (
  userId: UserId,
  id: ReferenceDocumentId,
) {
  yield* requirePermission(userId, sourcesManagePermission)
  const found = yield* (yield* SourceReader).find(id)

  if (Option.isNone(found)) {
    return yield* new UnknownReferenceDocument()
  }

  return found.value
})
