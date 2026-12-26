import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { editDocumentOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import type { DocumentDetails } from '../../domain/SourceModel.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as DocumentIdentity from './DocumentIdentity.js'

type Input = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
  readonly document: DocumentDetails
}

export const execute = Effect.fn('Sources.EditDocumentCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const referenceDocumentRepository = yield* ReferenceDocumentRepository
  const sourceReader = yield* SourceReader

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const id = input.documentId

        if (Option.isNone(yield* sourceReader.find(id))) {
          return yield* new ReferenceDocumentNotFound()
        }

        yield* DocumentIdentity.requireUniqueCode(input.document.code, Option.some(id))

        const document = yield* DocumentIdentity.claimEliIdentity(input.document, Option.some(id))

        yield* referenceDocumentRepository.edit({ ...document, id })

        return { id }
      }),
      ({ id: resourceId }) => ({ operation: editDocumentOperation, resourceId }),
    ),
  )
})
