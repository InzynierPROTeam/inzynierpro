import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { createOralCategoryOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const execute = Effect.fn('EditorialWork.CreateDocumentCategoryCommand.execute')(function* ({
  userId,
  documentId,
  name,
}: {
  readonly userId: UserId
  readonly documentId: ReferenceDocumentId
  readonly name: string
}) {
  const oralCategoryTree = yield* OralCategoryTree

  return yield* (yield* Transaction).run(
    (yield* StaffChanges).perform(
      userId,
      contentEditPermission,
      oralCategoryTree.documentRoot(documentId, name),
      ({ id }) => ({ operation: createOralCategoryOperation, resourceId: id }),
    ),
  )
})
