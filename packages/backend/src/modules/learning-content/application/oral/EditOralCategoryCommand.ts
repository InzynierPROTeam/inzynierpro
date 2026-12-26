import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { editOralCategoryOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { OralCategoryDetails } from '../../domain/ManagedOralCategory.js'
import { OralCategoryNotFound } from '../LearningContentApplicationErrors.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'

type Input = {
  readonly actorId: UserId
  readonly categoryId: OralQuestionCategoryId
  readonly details: OralCategoryDetails
}

export const execute = Effect.fn('LearningContent.EditOralCategoryCommand.execute')(function* (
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

        yield* oralCategoryRepository.edit(input.categoryId, input.details)
      }),
      () => ({ operation: editOralCategoryOperation, resourceId: input.categoryId }),
    ),
  )
})
