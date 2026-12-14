import { type Permission } from '@inzpro/domain/common/permission'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { type OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { type WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { type questionOperations } from '@inzpro/domain/modules/staff/staff-activity'
import { type RichContent, imageAssetIds } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { recordStaffActivity } from '~api/modules/staff/application/staff-activity.service.js'
import { StaffRepository } from '~api/modules/staff/application/staff.repository.js'

import { UnknownContentAsset, UnknownReferenceDocument } from '../domain/errors.js'
import { type DraftReference } from '../domain/question-draft.model.js'
import { ContentAssetReader } from './content-asset.reader.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'

export const changeContent = <A, E, R>(
  userId: UserId,
  permission: Permission,
  activity: (typeof questionOperations)[number],
  resourceId: (result: A) => WrittenQuestionId | OralQuestionId | OralKnowledgeCheckId,
  operation: Effect.Effect<A, E, R>,
) =>
  Transaction.use(transaction =>
    transaction.run(
      Effect.gen(function* () {
        const staffRepository = yield* StaffRepository

        yield* staffRepository.lockStaffManagement
        yield* requirePermission(userId, permission)

        const result = yield* operation
        yield* recordStaffActivity({
          actorId: userId,
          operation: activity,
          resourceId: resourceId(result),
        })

        return result
      }),
    ),
  )

export const requireStoredAssets = Effect.fn('LearningContent.requireStoredAssets')(function* (
  content: RichContent,
) {
  const contentAssetReader = yield* ContentAssetReader
  const assetIds = Arr.dedupe(imageAssetIds(content))

  if (assetIds.length === 0) {
    return
  }

  const stored = yield* contentAssetReader.locations(assetIds)

  if (stored.length < assetIds.length) {
    return yield* new UnknownContentAsset({
      assetIds: Arr.difference(
        assetIds,
        stored.map(asset => asset.id),
      ),
    })
  }
})

export const requireReferenceDocuments = Effect.fn('LearningContent.requireReferenceDocuments')(
  function* (references: ReadonlyArray<DraftReference>) {
    const referenceDocumentReader = yield* ReferenceDocumentReader
    const documentIds = references.map(reference => reference.documentId)

    if (!(yield* referenceDocumentReader.documentsExist(documentIds))) {
      return yield* new UnknownReferenceDocument()
    }
  },
)
