import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createTaskOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { WorkChangeRefused } from '../domain/WorkItemErrors.js'
import { ProposalWork, type Proposal } from './work-items/ProposalWork.js'

export const execute = Effect.fn('EditorialWork.ProposeCategoryCommand.execute')(function* ({
  actorId,
  input,
}: {
  readonly actorId: UserId
  readonly input: Proposal
}) {
  const create = Effect.gen(function* () {
    if ('categoryId' in input) {
      const roots = yield* (yield* OralCategoryTree).categories

      if (!roots.some(root => root.id === input.categoryId)) {
        return yield* new WorkChangeRefused({ reason: 'target_not_accepted' })
      }
    } else {
      const paths = yield* (yield* QualificationDirectory).paths

      if (!input.pathIds.every(id => paths.some(path => path.id === id))) {
        return yield* new WorkChangeRefused({ reason: 'target_not_accepted' })
      }
    }

    return yield* (yield* ProposalWork).category(actorId, input)
  })

  return yield* (yield* Transaction).run(
    (yield* StaffChanges).perform(actorId, contentEditPermission, create, ({ workItemId }) => ({
      operation: createTaskOperation,
      resourceId: workItemId,
    })),
  )
})
