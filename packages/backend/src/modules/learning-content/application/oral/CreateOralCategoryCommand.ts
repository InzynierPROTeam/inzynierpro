import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createOralCategoryOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { OralCategoryDetails } from '../../domain/ManagedOralCategory.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'

type Input = {
  readonly actorId: UserId
  readonly details: OralCategoryDetails
}

export const execute = Effect.fn('LearningContent.CreateOralCategoryCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralCategoryRepository = yield* OralCategoryRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      oralCategoryRepository.create(input.details),
      ({ id }) => ({ operation: createOralCategoryOperation, resourceId: id }),
    ),
  )
})
