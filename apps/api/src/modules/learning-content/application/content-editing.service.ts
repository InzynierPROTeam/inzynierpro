import type { Permission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  addedPathChange,
  removedPathChange,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type questionOperations } from '@inzpro/domain/modules/staff/staff-activity'
import { imageAssetIds, type RichContent } from '@inzpro/rich-content/rich-content'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffRepository } from '~api/modules/staff/application/staff.repository.js'

import {
  StaleWrittenDraft,
  UnavailableQuestionPath,
  UnknownContentAsset,
  UnknownReferenceDocument,
  UnknownWrittenQuestion,
} from '../domain/errors.js'
import type {
  EditableWrittenQuestion,
  WrittenDraft,
  WrittenDraftContent,
} from '../domain/written-draft.model.js'
import { ContentAssetReader } from './content-asset.reader.js'
import { type RecordedPathChange, WrittenDraftRepository } from './written-draft.repository.js'

export const changeContent = <A, E, R>(
  userId: UserId,
  permission: Permission,
  activity: (typeof questionOperations)[number],
  questionId: (result: A) => WrittenQuestionId,
  operation: Effect.Effect<A, E, R>,
) =>
  Transaction.use(transaction =>
    transaction.run(
      Effect.gen(function* () {
        const staffRepository = yield* StaffRepository

        yield* staffRepository.lockStaffManagement
        yield* requirePermission(userId, permission)

        const result = yield* operation
        yield* staffRepository.recordActivity({
          actorId: userId,
          operation: activity,
          resourceId: questionId(result),
        })

        return result
      }),
    ),
  )

export const lockWrittenQuestion = Effect.fn('LearningContent.lockWrittenQuestion')(function* (
  questionId: WrittenQuestionId,
) {
  const writtenDraftRepository = yield* WrittenDraftRepository
  const question = yield* writtenDraftRepository.lockQuestion(questionId)

  if (Option.isNone(question)) {
    return yield* new UnknownWrittenQuestion()
  }

  return question.value
})

export const requireOpenDraft = Effect.fn('LearningContent.requireOpenDraft')(function* (
  question: EditableWrittenQuestion,
  expected: { readonly revisionId: QuestionRevisionId; readonly version: WrittenDraft['version'] },
) {
  const isOpenDraft = Option.exists(
    question.draft,
    draft => draft.revisionId === expected.revisionId && draft.version === expected.version,
  )

  if (!isOpenDraft) {
    return yield* new StaleWrittenDraft()
  }
})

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
  function* (references: WrittenDraftContent['references']) {
    const writtenDraftRepository = yield* WrittenDraftRepository
    const documentIds = references.map(reference => reference.documentId)

    if (!(yield* writtenDraftRepository.documentsExist(documentIds))) {
      return yield* new UnknownReferenceDocument()
    }
  },
)

export const changeQuestionPaths = Effect.fn('LearningContent.changeQuestionPaths')(
  function* (change: {
    readonly question: Pick<EditableWrittenQuestion, 'id' | 'documentId'>
    readonly actorId: UserId
    readonly pathIds: ReadonlyArray<QualificationPathId>
  }) {
    const writtenDraftRepository = yield* WrittenDraftRepository
    const { id: questionId, documentId } = change.question
    const chosen = Arr.dedupe(change.pathIds)
    const available = yield* writtenDraftRepository.pathIdsWithDocument(documentId)

    if (Arr.difference(chosen, available).length > 0) {
      return yield* new UnavailableQuestionPath()
    }

    const assigned = yield* writtenDraftRepository.assignedPathIds(questionId)
    const added = Arr.difference(chosen, assigned)
    const removed = Arr.difference(assigned, chosen)

    if (added.length === 0 && removed.length === 0) {
      return
    }

    yield* writtenDraftRepository.assignPaths(questionId, documentId, added)
    yield* writtenDraftRepository.unassignPaths(questionId, removed)
    yield* writtenDraftRepository.recordPathChanges({
      questionId,
      actorId: change.actorId,
      changedAt: yield* DateTime.now,
      changes: [
        ...added.map((pathId): RecordedPathChange => ({ pathId, change: addedPathChange })),
        ...removed.map((pathId): RecordedPathChange => ({ pathId, change: removedPathChange })),
      ],
    })
  },
)
