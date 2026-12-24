import {
  contentVerifyPermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { confirmReferenceCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import {
  type WorkItemId,
  workKindReferenceCheck,
  workStatusDone,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  isActiveWork,
  ReferenceCheckRecords,
  ReferenceChecks,
  WorkChangeRefused,
  WorkItemCommand,
  WorkItemNotFound,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { EditionComparisons } from '~backend/modules/sources/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { canResolveReferenceCheck } from './ReferenceCheckResolutionPolicy.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly reasoning: typeof VerificationReasoning.Type
}

export const execute = Effect.fn('ConfirmReferenceCheckCommand.execute')(function* ({
  actorId,
  itemId,
  reasoning,
}: Input) {
  const transaction = yield* Transaction
  const staffAccess = yield* StaffAccess
  const staffChanges = yield* StaffChanges
  const referenceCheckRecords = yield* ReferenceCheckRecords
  const referenceChecks = yield* ReferenceChecks
  const workItems = yield* WorkItems
  const editionComparisons = yield* EditionComparisons

  const confirm = Effect.gen(function* () {
    yield* staffAccess.require(actorId, contentVerifyPermission)

    const item = yield* workItems.lock(itemId)
    const check = yield* referenceCheckRecords.find(itemId)

    if (item.kind !== workKindReferenceCheck || Option.isNone(check)) {
      return yield* new WorkItemNotFound()
    }

    if (!isActiveWork(item.status)) {
      return yield* new WorkChangeRefused({ reason: 'item_closed' })
    }

    const comparison = yield* editionComparisons.compare(check.value)

    if (!(yield* canResolveReferenceCheck(check.value, comparison))) {
      return yield* new WorkChangeRefused({ reason: 'reference_unresolvable' })
    }

    yield* referenceChecks.addVerification(itemId, actorId, reasoning)
    yield* workItems.apply(
      Option.some(actorId),
      item,
      WorkItemCommand.Settle({ status: workStatusDone }),
    )
  })

  yield* transaction.run(
    staffChanges.perform(actorId, workItemsHandlePermission, confirm, () => ({
      operation: confirmReferenceCheckOperation,
      resourceId: itemId,
    })),
  )
}, InfrastructureError.wrap('ConfirmReferenceCheckCommand'))
