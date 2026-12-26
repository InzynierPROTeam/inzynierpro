import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { deleteOralCategoryOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { OralCategoryInUse, OralCategoryNotFound } from '../LearningContentApplicationErrors.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'

type Input = {
  readonly actorId: UserId
  readonly categoryId: OralQuestionCategoryId
}

export const execute = Effect.fn('LearningContent.DeleteOralCategoryCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralCategoryRepository = yield* OralCategoryRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        if (!(yield* oralCategoryRepository.lock(input.categoryId))) {
          return yield* new OralCategoryNotFound()
        }

        if (yield* oralCategoryRepository.isUsed(input.categoryId)) {
          return yield* new OralCategoryInUse()
        }

        yield* oralCategoryRepository.remove(input.categoryId)
      }),
      () => ({ operation: deleteOralCategoryOperation, resourceId: input.categoryId }),
    ),
  )
})
