import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { withdrawKnowledgeCheckRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { KnowledgeCheckRevisionRef } from '../domain/KnowledgeCheckDraftModel.js'
import { UnwithdrawableKnowledgeCheckRevision } from '../domain/KnowledgeCheckErrors.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { KnowledgeCheckDraftRepository } from './KnowledgeCheckDraftRepository.js'
import { KnowledgeCheckEditingService } from './KnowledgeCheckEditingService.js'
import { OralEditingService } from './OralEditingService.js'

export const withdrawKnowledgeCheckRevision = Effect.fn(
  'LearningContent.withdrawKnowledgeCheckRevision',
)(function* (userId: UserId, target: KnowledgeCheckRevisionRef, reason: string) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentPublishPermission,
      withdrawKnowledgeCheckRevisionOperation,
      () => target.checkId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService
        const knowledgeCheckEditingService = yield* KnowledgeCheckEditingService

        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        yield* oralEditingService.lockOralQuestion(target.questionId)
        const check = yield* knowledgeCheckEditingService.lockKnowledgeCheck(target)

        if (!check.published || check.withdrawn || check.currentRevisionId !== target.revisionId) {
          return yield* new UnwithdrawableKnowledgeCheckRevision()
        }

        yield* knowledgeCheckDraftRepository.withdrawRevision({
          revisionId: target.revisionId,
          reason,
        })
      }),
    ),
  )
})
