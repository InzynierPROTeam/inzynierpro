import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import { SourceReader } from '../ports/SourceReader.js'

type Input = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
}

export const execute = Effect.fn('Sources.GetDocumentQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const sourceReader = yield* SourceReader
  const document = yield* sourceReader.find(input.documentId)

  if (Option.isNone(document)) {
    return yield* new ReferenceDocumentNotFound()
  }

  return document.value
})
