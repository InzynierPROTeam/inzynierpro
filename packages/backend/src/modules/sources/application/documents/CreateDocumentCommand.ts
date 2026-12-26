import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createDocumentOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { DocumentDetails } from '../../domain/SourceModel.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import * as DocumentIdentity from './DocumentIdentity.js'

type Input = { readonly actorId: UserId; readonly document: DocumentDetails }

export const execute = Effect.fn('Sources.CreateDocumentCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const referenceDocumentRepository = yield* ReferenceDocumentRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        yield* DocumentIdentity.requireUniqueCode(input.document.code, Option.none())

        const document = yield* DocumentIdentity.claimEliIdentity(input.document, Option.none())

        return yield* referenceDocumentRepository.create(document)
      }),
      ({ id: resourceId }) => ({ operation: createDocumentOperation, resourceId }),
    ),
  )
})
