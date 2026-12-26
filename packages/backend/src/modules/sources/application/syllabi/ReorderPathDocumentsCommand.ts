import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { reorderPathDocumentsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as PathScopeRules from '../../domain/PathScopeRules.js'
import { SyllabusNotFound, SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'
import { PathScopeRepository } from '../ports/PathScopeRepository.js'

type Input = {
  readonly actorId: UserId
  readonly pathId: QualificationPathId
  readonly documentIds: ReadonlyArray<ReferenceDocumentId>
}

export const execute = Effect.fn('Sources.ReorderPathDocumentsCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const pathScopeReader = yield* PathScopeReader
  const pathScopeRepository = yield* PathScopeRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        yield* pathScopeRepository.lock(input.pathId)

        const documents = yield* pathScopeReader.documents(input.pathId)

        if (documents.length === 0) {
          return yield* new SyllabusNotFound()
        }

        const documentIds = documents.map(document => document.id)

        if (!PathScopeRules.ordersEveryDocument(documentIds, input.documentIds)) {
          return yield* new SyllabusRefused({ reason: 'incompleteOrder' })
        }

        yield* pathScopeRepository.reorder(input.pathId, input.documentIds)
      }),
      () => ({ operation: reorderPathDocumentsOperation, resourceId: input.pathId }),
    ),
  )
})
